import { balance as defaultBalance, type Balance, type DefenderId } from './balance';
import { encounterType } from './encounters';
import { distance, nodePoint, outgoing, type LevelDef, type Point } from './levels';
import { createRng } from './rng';
import { passiveAttackFactor, passiveRepair, passiveSpeed, type PassiveMode } from './passive';

/*
 * Pure game simulation. No Phaser here: the scene reads the state and renders it.
 *
 *   step(dt) ──▶ 1. move the bus along the route graph (forks: player choice or random)
 *               2. reveal: hidden defenders appear when the bus gets within their revealTiles
 *                  land: paid actions apply their effect once their animation arrives (delayMs)
 *               3. defenders move inside their leash around home: chase the bus or wander
 *               4. defenders tick: stun timers, slow (sindicalista), buff (musicalizador), shoot
 *               5. bus basic attack on the nearest present defender in range
 *               6. action cooldowns tick
 *               7. outcome: exit reached ⇒ victory · hp ≤ 0 ⇒ defeat
 *
 * A defender is "present" once revealed and while alive. Hidden defenders do nothing and
 * cannot be targeted: the player discovers them as the bus advances.
 */

export interface DefenderState {
  id: number;
  type: DefenderId;
  variant: number;
  moving: boolean;
  actedAtMs: number;
  defeatedAtMs: number;
  pos: Point;
  /** Center of the leash: the defender never strays farther than leashTiles from here. */
  home: Point;
  wanderTarget: Point | null;
  revealed: boolean;
  revealedAtMs: number;
  hp: number;
  maxHp: number;
  damage: number;
  cooldownLeft: number;
  stunnedLeft: number;
  alive: boolean;
}

export interface BusState {
  passive: PassiveMode;
  from: string;
  to: string;
  traveled: number;
  pos: Point;
  hp: number;
  maxHp: number;
  attackCooldownLeft: number;
  slowed: boolean;
  /** A police cordon is physically closing the current street. */
  blocked: boolean;
}

export type SimEvent =
  | { kind: 'busShot'; target: number }
  | { kind: 'defenderShot'; source: number; damage: number }
  | { kind: 'defenderRevealed'; target: number }
  | { kind: 'defenderKilled'; target: number; reward: number }
  | { kind: 'actionUsed'; action: string; targets: number[]; delayMs: number }
  | { kind: 'actionLanded'; action: string; targets: number[] }
  | { kind: 'trapitoTheft'; source: number; coins: number }
  | { kind: 'forkTaken'; node: string; to: string; random: boolean };

export type Outcome = 'playing' | 'victory' | 'defeat';

export interface SimState {
  level: LevelDef;
  balance: Balance;
  timeMs: number;
  bus: BusState;
  defenders: DefenderState[];
  coins: number;
  /** Coins earned during the run, spent or not. Base of the end-of-run payout. */
  earned: number;
  deck: string[];
  actionCooldownLeft: Record<string, number>;
  choices: Record<string, string>;
  outcome: Outcome;
  /** Actions already paid for whose effect lands when their animation arrives. */
  pending: Array<{ action: string; targets: Array<{ id: number; effect: number }>; origin: Point; landsAtMs: number }>;
  powerOutages: Array<{ center: Point; radius: number; untilMs: number }>;
  events: SimEvent[];
  kills: number;
  /** Applied by a failed Channel van QTE: every special-card use costs extra coins this run. */
  cardTax: number;
  rng: () => number;
}

export interface SimOptions {
  seed?: number;
  deck?: string[];
  balance?: Balance;
}

export function createSim(level: LevelDef, opts: SimOptions = {}): SimState {
  const b = opts.balance ?? defaultBalance;
  const deck = opts.deck ?? b.defaultDeck;
  const first = outgoing(level, level.start)[0];
  const defenders = level.defenders.map((d, i) => {
    const type = encounterType(level.id, i, d.type);
    const stats = b.defenders[type];
    const hp = Math.round(stats.hp * level.difficulty.hpMultiplier);
    return {
      id: i,
      type,
      variant: d.variant ?? i % 3,
      moving: false,
      actedAtMs: -Infinity,
      defeatedAtMs: -Infinity,
      pos: { x: d.col, y: d.row },
      home: { x: d.col, y: d.row },
      wanderTarget: null,
      revealed: false,
      revealedAtMs: 0,
      hp,
      maxHp: hp,
      damage: stats.damage * level.difficulty.damageMultiplier,
      cooldownLeft: 0,
      stunnedLeft: 0,
      alive: true,
    };
  });
  return {
    level,
    balance: b,
    timeMs: 0,
    bus: {
      passive: 'shoot',
      from: level.start,
      to: first,
      traveled: 0,
      pos: nodePoint(level, level.start),
      hp: b.bus.maxHp,
      maxHp: b.bus.maxHp,
      attackCooldownLeft: 0,
      slowed: false,
      blocked: false,
    },
    defenders,
    coins: 0,
    earned: 0,
    deck: [...deck],
    actionCooldownLeft: Object.fromEntries(deck.map((a) => [a, 0])),
    choices: {},
    outcome: 'playing',
    pending: [],
    powerOutages: [],
    events: [],
    kills: 0,
    cardTax: 0,
    rng: createRng(opts.seed ?? 1),
  };
}

export const isPresent = (d: DefenderState) => d.alive && d.revealed;
const isActive = (d: DefenderState) => isPresent(d) && d.stunnedLeft <= 0;

function revealDefenders(s: SimState) {
  for (const d of s.defenders) {
    if (d.revealed || !d.alive) continue;
    if (distance(d.home, s.bus.pos) <= s.balance.defenders[d.type].revealTiles) {
      d.revealed = true;
      d.revealedAtMs = s.timeMs;
      s.events.push({ kind: 'defenderRevealed', target: d.id });
    }
  }
}

/** Return p pulled back inside the circle (center, radius) and inside the level grid. */
function clampToLeash(p: Point, center: Point, radius: number, level: LevelDef): Point {
  let { x, y } = p;
  const dist = distance(p, center);
  if (dist > radius) {
    x = center.x + ((x - center.x) / dist) * radius;
    y = center.y + ((y - center.y) / dist) * radius;
  }
  return { x: Math.max(0, Math.min(level.cols - 1, x)), y: Math.max(0, Math.min(level.rows - 1, y)) };
}

function moveToward(d: DefenderState, target: Point, maxStep: number): boolean {
  const dist = distance(d.pos, target);
  d.moving = dist > 0.001 && maxStep > 0;
  if (dist <= maxStep) {
    d.pos = { ...target };
    return true;
  }
  d.pos = { x: d.pos.x + ((target.x - d.pos.x) / dist) * maxStep, y: d.pos.y + ((target.y - d.pos.y) / dist) * maxStep };
  return false;
}

/** Chase the bus while it is close to home, otherwise wander inside the leash. */
function moveDefenders(s: SimState, dtMs: number) {
  for (const d of s.defenders) {
    d.moving = false;
    if (!isActive(d)) continue;
    const stats = s.balance.defenders[d.type];
    const stepLen = (stats.speedTilesPerSec * dtMs) / 1000;
    const busDist = distance(s.bus.pos, d.home);
    if (busDist <= stats.leashTiles + stats.rangeTiles) {
      d.wanderTarget = null;
      if (distance(d.pos, s.bus.pos) <= stats.rangeTiles * 0.7) continue;
      moveToward(d, clampToLeash(s.bus.pos, d.home, stats.leashTiles, s.level), stepLen);
    } else {
      if (!d.wanderTarget) {
        const ang = s.rng() * Math.PI * 2;
        const r = Math.sqrt(s.rng()) * stats.leashTiles;
        d.wanderTarget = clampToLeash({ x: d.home.x + Math.cos(ang) * r, y: d.home.y + Math.sin(ang) * r }, d.home, stats.leashTiles, s.level);
      }
      if (moveToward(d, d.wanderTarget, stepLen * 0.5)) d.wanderTarget = null;
    }
  }
}

/** Return the next fork the bus will reach (a node with more than one exit), or null. */
export function nextFork(s: SimState): string | null {
  let node = s.bus.to;
  for (let guard = 0; guard < 100; guard++) {
    const outs = outgoing(s.level, node);
    if (outs.length > 1) return node;
    if (outs.length === 0) return null;
    node = outs[0];
  }
  return null;
}

/** Record the player's branch at a fork. Ignored if the branch does not leave that node. */
export function chooseBranch(s: SimState, fork: string, to: string): boolean {
  if (!outgoing(s.level, fork).includes(to)) return false;
  s.choices[fork] = to;
  return true;
}

function damageDefender(s: SimState, d: DefenderState, amount: number) {
  if (!d.alive) return;
  d.hp -= amount;
  if (d.hp <= 0) {
    d.hp = 0;
    d.alive = false;
    d.moving = false;
    d.defeatedAtMs = s.timeMs;
    const reward = s.balance.defenders[d.type].reward;
    s.coins += reward;
    s.earned += reward;
    s.kills += 1;
    s.events.push({ kind: 'defenderKilled', target: d.id, reward });
  }
}

function moveBus(s: SimState, dtMs: number) {
  const bus = s.bus;
  const blocker = s.defenders.find((d) => isActive(d) && s.balance.defenders[d.type].roadblock && distance(d.pos, bus.pos) <= s.balance.defenders[d.type].rangeTiles);
  bus.blocked = !!blocker;
  if (blocker) {
    bus.slowed = true;
    return;
  }
  const slow = s.defenders
    .filter((d) => isActive(d) && s.balance.defenders[d.type].slowFactor !== undefined)
    .filter((d) => distance(d.pos, bus.pos) <= s.balance.defenders[d.type].rangeTiles)
    .reduce((min, d) => Math.min(min, s.balance.defenders[d.type].slowFactor as number), 1);
  bus.slowed = slow < 1;
  let remaining = (s.balance.bus.speedTilesPerSec * passiveSpeed(bus.passive) * slow * dtMs) / 1000;
  while (remaining > 0) {
    const a = nodePoint(s.level, bus.from);
    const b = nodePoint(s.level, bus.to);
    const len = distance(a, b);
    const left = len - bus.traveled;
    if (remaining < left) {
      bus.traveled += remaining;
      remaining = 0;
    } else {
      remaining -= left;
      bus.from = bus.to;
      bus.traveled = 0;
      if (bus.from === s.level.exit) {
        bus.pos = nodePoint(s.level, bus.from);
        s.outcome = 'victory';
        return;
      }
      const outs = outgoing(s.level, bus.from);
      if (outs.length === 1) {
        bus.to = outs[0];
      } else {
        const chosen = s.choices[bus.from];
        const random = chosen === undefined;
        bus.to = chosen ?? outs[Math.floor(s.rng() * outs.length)];
        s.events.push({ kind: 'forkTaken', node: bus.from, to: bus.to, random });
      }
    }
  }
  const a = nodePoint(s.level, bus.from);
  const b = nodePoint(s.level, bus.to);
  const len = distance(a, b);
  const t = len === 0 ? 0 : bus.traveled / len;
  bus.pos = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function defendersAct(s: SimState, dtMs: number) {
  const musicos = s.defenders.filter((d) => isActive(d) && s.balance.defenders[d.type].buffMultiplier !== undefined);
  for (const d of s.defenders) {
    if (!isPresent(d)) continue;
    d.stunnedLeft = Math.max(0, d.stunnedLeft - dtMs);
    d.cooldownLeft = Math.max(0, d.cooldownLeft - dtMs);
    const stats = s.balance.defenders[d.type];
    if (!isActive(d)) continue;
    if (distance(d.pos, s.bus.pos) > stats.rangeTiles) continue;
    if (d.cooldownLeft > 0) continue;
    d.actedAtMs = s.timeMs;
    d.cooldownLeft = stats.cooldownMs;
    if (stats.stealCoins !== undefined) {
      const stolen = Math.min(s.coins, stats.stealCoins);
      s.coins -= stolen;
      d.alive = false;
      d.moving = false;
      d.defeatedAtMs = s.timeMs;
      s.events.push({ kind: 'trapitoTheft', source: d.id, coins: stolen });
      continue;
    }
    if (d.damage <= 0) continue;
    const buff = musicos
      .filter((m) => m.id !== d.id && distance(m.pos, d.pos) <= s.balance.defenders[m.type].rangeTiles)
      .reduce((max, m) => Math.max(max, s.balance.defenders[m.type].buffMultiplier as number), 1);
    const damage = d.damage * buff * (1 - s.balance.bus.armor);
    s.bus.hp -= damage;
    s.events.push({ kind: 'defenderShot', source: d.id, damage });
  }
}

function busAttack(s: SimState, dtMs: number) {
  const bus = s.bus;
  const atk = s.balance.bus.basicAttack;
  bus.attackCooldownLeft = Math.max(0, bus.attackCooldownLeft - dtMs);
  if (bus.attackCooldownLeft > 0) return;
  let target: DefenderState | null = null;
  let best = Infinity;
  for (const d of s.defenders) {
    if (!isPresent(d)) continue;
    const dist = distance(d.pos, bus.pos);
    if (dist <= atk.rangeTiles && dist < best) {
      best = dist;
      target = d;
    }
  }
  if (!target) return;
  bus.attackCooldownLeft = atk.cooldownMs;
  s.events.push({ kind: 'busShot', target: target.id });
  damageDefender(s, target, atk.damage * passiveAttackFactor(bus.passive));
}

/** Advance the simulation by dtMs. Large steps are split so nothing tunnels through a range. */
export function step(s: SimState, dtMs: number) {
  const MAX_TICK = 50;
  let left = dtMs;
  while (left > 0 && s.outcome === 'playing') {
    const dt = Math.min(MAX_TICK, left);
    left -= dt;
    s.timeMs += dt;
    s.powerOutages = s.powerOutages.filter((outage) => outage.untilMs > s.timeMs);
    moveBus(s, dt);
    if (s.outcome !== 'playing') break;
    revealDefenders(s);
    landActions(s);
    moveDefenders(s, dt);
    defendersAct(s, dt);
    if (s.bus.hp > 0) s.bus.hp = passiveRepair(s.bus.passive, s.bus.hp, s.bus.maxHp, dt);
    busAttack(s, dt);
    for (const a of s.deck) s.actionCooldownLeft[a] = Math.max(0, s.actionCooldownLeft[a] - dt);
    if (s.bus.hp <= 0) {
      s.bus.hp = 0;
      s.outcome = 'defeat';
    }
  }
}

/** Return the defenders an action would hit right now, with the effect on each. */
export function actionTargets(s: SimState, actionId: string): Array<{ defender: DefenderState; effect: number }> {
  const action = s.balance.actions[actionId];
  const inRange = s.defenders
    .filter((d) => isPresent(d) && distance(d.pos, s.bus.pos) <= action.radiusTiles)
    .map((d) => ({ defender: d, effect: action.power * s.balance.coefficients[actionId][d.type] }));
  if (action.kind === 'area_damage' || action.kind === 'area_stun') {
    if (action.maxTargets === undefined) return inRange;
    return inRange.sort((a, b) => distance(a.defender.pos, s.bus.pos) - distance(b.defender.pos, s.bus.pos) || a.defender.id - b.defender.id).slice(0, action.maxTargets);
  }
  if (inRange.length === 0) return [];
  const score = (t: { defender: DefenderState; effect: number }) =>
    action.kind === 'single_damage'
      ? Math.min(t.effect, t.defender.hp)
      : t.effect * (t.defender.damage + (s.balance.defenders[t.defender.type].slowFactor ? 10 : 0) + 1);
  return [inRange.reduce((best, t) => (score(t) > score(best) ? t : best))];
}

export type UseActionResult = 'ok' | 'not_in_deck' | 'cooldown' | 'no_coins' | 'blocked' | 'finished';

/** A nearby police cordon closes the street and prevents exterior reinforcements from entering. */
export function isRoadBlocked(s: SimState): boolean {
  return s.defenders.some((d) => isActive(d) && s.balance.defenders[d.type].roadblock && distance(d.pos, s.bus.pos) <= s.balance.defenders[d.type].rangeTiles + 0.5);
}

/** Spend coins on an action and apply it immediately. */
export function useAction(s: SimState, actionId: string): UseActionResult {
  if (s.outcome !== 'playing') return 'finished';
  if (!s.deck.includes(actionId)) return 'not_in_deck';
  if (s.actionCooldownLeft[actionId] > 0) return 'cooldown';
  const action = s.balance.actions[actionId];
  if (actionId === 'refuerzos' && isRoadBlocked(s)) return 'blocked';
  const totalCost = action.cost + (action.specialCard ? s.cardTax : 0);
  if (s.coins < totalCost) return 'no_coins';
  s.coins -= totalCost;
  s.actionCooldownLeft[actionId] = action.cooldownMs;
  const targets = actionTargets(s, actionId).map((t) => ({ id: t.defender.id, effect: t.effect }));
  s.pending.push({ action: actionId, targets, origin: { ...s.bus.pos }, landsAtMs: s.timeMs + action.delayMs });
  s.events.push({ kind: 'actionUsed', action: actionId, targets: targets.map((t) => t.id), delayMs: action.delayMs });
  if (action.delayMs <= 0) landActions(s);
  return 'ok';
}

/** Push the bus backwards along its current route, used when the Gordo Ventilador hits it. */
export function rewindBus(s: SimState, tiles: number) {
  let remaining = Math.max(0, tiles);
  while (remaining > 0) {
    if (s.bus.traveled >= remaining) {
      s.bus.traveled -= remaining;
      break;
    }
    remaining -= s.bus.traveled;
    const current = s.bus.from;
    const previous = s.level.edges.find(([, to]) => to === current)?.[0];
    if (!previous) {
      s.bus.traveled = 0;
      break;
    }
    s.bus.to = current;
    s.bus.from = previous;
    s.bus.traveled = distance(nodePoint(s.level, previous), nodePoint(s.level, current));
  }
  const a = nodePoint(s.level, s.bus.from);
  const b = nodePoint(s.level, s.bus.to);
  const length = distance(a, b);
  const t = length === 0 ? 0 : s.bus.traveled / length;
  s.bus.pos = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Apply the actions whose animation has arrived. Targets that died meanwhile are skipped. */
function landActions(s: SimState) {
  const due = s.pending.filter((p) => p.landsAtMs <= s.timeMs);
  if (due.length === 0) return;
  s.pending = s.pending.filter((p) => p.landsAtMs > s.timeMs);
  for (const p of due) {
    const action = s.balance.actions[p.action];
    if (p.action === 'cortar_luz') s.powerOutages.push({ center: p.origin, radius: action.radiusTiles, untilMs: s.timeMs + action.power });
    for (const { id, effect } of p.targets) {
      const d = s.defenders[id];
      if (!d.alive) continue;
      if (action.kind === 'area_damage' || action.kind === 'single_damage') damageDefender(s, d, effect);
      else d.stunnedLeft = Math.max(d.stunnedLeft, effect);
    }
    s.events.push({ kind: 'actionLanded', action: p.action, targets: p.targets.map((t) => t.id) });
  }
}

/** Street lamps lose power only inside the cut's radius and regain it when its timer ends. */
export function isLampPowered(s: SimState, position: Point): boolean {
  return !s.powerOutages.some((outage) => s.timeMs < outage.untilMs && distance(outage.center, position) <= outage.radius);
}

/** Return and clear the events produced since the last call. */
export function drainEvents(s: SimState): SimEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}
