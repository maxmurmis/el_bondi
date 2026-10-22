import raw from '../data/boss.json';
import { balance as defaultBalance, type Balance } from './balance';
import type { Point } from './levels';
import type { Outcome, SimOptions, UseActionResult } from './sim';
import { createRng } from './rng';
import { passiveAttackFactor, passiveRepair, passiveSpeed, type PassiveMode } from './passive';

export type MinionKind = 'trepador' | 'cascotero' | 'abanderado';
export type BossPhase = 'emerge' | 'laugh' | 'windup' | 'impact' | 'vulnerable' | 'chant' | 'hide' | 'hidden';
export type AttackKind = 'stone' | 'drum';
export const bossConfig = raw;
export const MINION_KINDS: MinionKind[] = ['trepador', 'cascotero', 'abanderado'];
export interface Minion {
  id: number; kind: MinionKind; progress: number; hp: number; stunnedMs: number; cooldownMs: number; attached: boolean;
}
export interface Hazard { kind: AttackKind; progress: number; radius: number; active: boolean }
export type BossEvent =
  | { kind: 'phase'; phase: BossPhase }
  | { kind: 'impact'; attack: AttackKind; hit: boolean; progress: number }
  | { kind: 'shot'; target: number | 'boss' }
  | { kind: 'hurt'; damage: number }
  | { kind: 'kill'; target: number; reward: number }
  | { kind: 'action'; action: string; targets: Array<number | 'boss'>; delayMs: number };
export interface BossState {
  balance: Balance; deck: string[]; timeMs: number; outcome: Outcome;
  bus: { hp: number; maxHp: number; progress: number; direction: -1 | 0 | 1; cooldownMs: number; passive: PassiveMode };
  boss: { hp: number; phase: BossPhase; leftMs: number; durationMs: number; attack: AttackKind; attacks: number; stunnedMs: number };
  hazard: Hazard | null; minions: Minion[]; coins: number; earned: number; kills: number;
  actionCooldownLeft: Record<string, number>;
  pending: Array<{ action: string; targets: Array<number | 'boss'>; landsAtMs: number }>;
  events: BossEvent[]; nextSpawnMs: number; nextId: number; rng: () => number;
}

export const wrap = (t: number) => ((t % 1) + 1) % 1;
export const ringDistance = (a: number, b: number) => Math.abs(ringDelta(a, b));
/** Signed shortest distance, including the seam between the start/end of the loop. */
export const ringDelta = (from: number, to: number) => wrap(to - from + 0.5) - 0.5;

/** Arc-length interpolation: constant vehicle speed even on streets of different lengths. */
export function arenaPoint(progress: number): Point {
  const points = bossConfig.path;
  const lengths = points.map((p, i) => Math.hypot(p[0] - points[(i + 1) % points.length][0], p[1] - points[(i + 1) % points.length][1]));
  let remaining = wrap(progress) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < points.length; i++) {
    if (remaining <= lengths[i] || i === points.length - 1) {
      const a = points[i], b = points[(i + 1) % points.length];
      const t = remaining / lengths[i];
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t };
    }
    remaining -= lengths[i];
  }
  return { x: points[0][0], y: points[0][1] };
}

export function createBoss(opts: SimOptions = {}): BossState {
  const b = opts.balance ?? defaultBalance;
  const deck = [...(opts.deck ?? b.defaultDeck)].filter((id) => b.actions[id]);
  return {
    balance: b, deck, timeMs: 0, outcome: 'playing',
    bus: { hp: b.bus.maxHp, maxHp: b.bus.maxHp, progress: bossConfig.startProgress, direction: 1, cooldownMs: 0, passive: 'shoot' },
    boss: { hp: bossConfig.hp, phase: 'emerge', leftMs: bossConfig.phaseMs.emerge, durationMs: bossConfig.phaseMs.emerge, attack: 'stone', attacks: 0, stunnedMs: 0 },
    hazard: null, minions: [], coins: bossConfig.startingCoins, earned: 0, kills: 0,
    actionCooldownLeft: Object.fromEntries(deck.map((id) => [id, 0])), pending: [], events: [],
    nextSpawnMs: bossConfig.spawnAfterMs, nextId: 0, rng: createRng(opts.seed ?? 1),
  };
}

export function bossExposed(s: BossState) {
  return s.boss.hp > 0 && !['hidden', 'hide', 'emerge'].includes(s.boss.phase);
}

function phase(s: BossState, next: BossPhase, duration: number) {
  s.boss.phase = next;
  s.boss.leftMs = duration;
  s.boss.durationMs = duration;
  s.events.push({ kind: 'phase', phase: next });
}

function hurt(s: BossState, damage: number) {
  const hit = damage * (1 - s.balance.bus.armor);
  s.bus.hp = Math.max(0, s.bus.hp - hit);
  s.events.push({ kind: 'hurt', damage: hit });
}

function changePhase(s: BossState) {
  const d = bossConfig.phaseMs;
  switch (s.boss.phase) {
    case 'emerge': phase(s, 'laugh', d.laugh); break;
    case 'laugh': {
      s.boss.attack = s.boss.attacks % 2 === 0 ? 'stone' : 'drum';
      s.hazard = { kind: s.boss.attack, progress: s.bus.progress, radius: bossConfig[s.boss.attack].radius, active: false };
      phase(s, 'windup', d[s.boss.attack]);
      break;
    }
    case 'windup': {
      const hazard = s.hazard!;
      hazard.active = true;
      const hit = ringDistance(s.bus.progress, hazard.progress) <= hazard.radius;
      if (hit) hurt(s, bossConfig[hazard.kind].damage);
      s.events.push({ kind: 'impact', attack: hazard.kind, hit, progress: hazard.progress });
      s.boss.attacks++;
      phase(s, 'impact', d.impact);
      break;
    }
    case 'impact': s.hazard = null; phase(s, 'vulnerable', d.vulnerable); break;
    case 'vulnerable': phase(s, 'chant', d.chant); break;
    case 'chant': phase(s, 'hide', d.hide); break;
    case 'hide': phase(s, 'hidden', d.hidden); break;
    case 'hidden': phase(s, 'emerge', d.emerge); break;
  }
}

function damageTarget(s: BossState, target: number | 'boss', damage: number) {
  if (target === 'boss') {
    // Delayed actions cannot damage the boss through the stadium after he hides.
    if (bossExposed(s)) s.boss.hp = Math.max(0, s.boss.hp - damage * (s.boss.phase === 'vulnerable' ? bossConfig.vulnerableMultiplier : 1));
    return;
  }
  const m = s.minions.find((m) => m.id === target && m.hp > 0);
  if (!m) return;
  m.hp = Math.max(0, m.hp - damage);
  if (m.hp === 0) {
    const reward = bossConfig.minions[m.kind].reward;
    s.coins += reward; s.earned += reward; s.kills++;
    s.events.push({ kind: 'kill', target, reward });
  }
}

export function bossActionTargets(s: BossState, id: string): Array<number | 'boss'> {
  const action = s.balance.actions[id];
  if (!action) return [];
  const targets: Array<number | 'boss'> = s.minions
    .filter((m) => m.hp > 0 && ringDistance(m.progress, s.bus.progress) * bossConfig.pathTiles <= action.radiusTiles)
    .map((m) => m.id);
  if (bossExposed(s)) targets.push('boss'); // Boss towers over every perimeter street.
  if (action.kind === 'single_damage') return bossExposed(s) ? ['boss'] : targets.slice(0, 1);
  if (action.kind === 'single_stun') return targets.length ? [targets[0]] : [];
  return targets;
}

export function useBossAction(s: BossState, id: string): UseActionResult {
  if (s.outcome !== 'playing') return 'finished';
  if (!s.deck.includes(id)) return 'not_in_deck';
  if (s.actionCooldownLeft[id] > 0) return 'cooldown';
  const a = s.balance.actions[id];
  if (s.coins < a.cost) return 'no_coins';
  if (bossActionTargets(s, id).length === 0) return 'ok'; // No charge for an empty cast.
  s.coins -= a.cost;
  s.actionCooldownLeft[id] = a.cooldownMs;
  const targets = bossActionTargets(s, id);
  s.pending.push({ action: id, targets, landsAtMs: s.timeMs + a.delayMs });
  s.events.push({ kind: 'action', action: id, targets, delayMs: a.delayMs });
  return 'ok';
}

function landActions(s: BossState) {
  const due = s.pending.filter((p) => p.landsAtMs <= s.timeMs);
  s.pending = s.pending.filter((p) => p.landsAtMs > s.timeMs);
  for (const p of due) {
    const a = s.balance.actions[p.action];
    const coefficients = bossConfig.actionCoefficients[p.action as keyof typeof bossConfig.actionCoefficients];
    if (!coefficients) continue;
    for (const id of p.targets) {
      const m = id === 'boss' ? null : s.minions.find((m) => m.id === id && m.hp > 0);
      if (id !== 'boss' && !m) continue;
      const effect = a.power * coefficients[m?.kind ?? 'boss'];
      if (a.kind === 'area_damage' || a.kind === 'single_damage') damageTarget(s, id, effect);
      else if (m) m.stunnedMs = Math.max(m.stunnedMs, effect);
      else if (bossExposed(s)) s.boss.stunnedMs = Math.max(s.boss.stunnedMs, Math.min(effect, bossConfig.maxBossStunMs));
    }
  }
}

function moveMinions(s: BossState, dt: number) {
  for (const m of s.minions) {
    if (m.hp <= 0) continue;
    m.cooldownMs = Math.max(0, m.cooldownMs - dt);
    m.stunnedMs = Math.max(0, m.stunnedMs - dt);
    if (m.stunnedMs > 0) { m.attached = false; continue; }
    const stats = bossConfig.minions[m.kind];
    const delta = ringDelta(m.progress, s.bus.progress);
    const distance = Math.abs(delta);
    if (m.kind === 'trepador' && distance < stats.range) m.attached = true;
    if (m.attached) m.progress = s.bus.progress;
    else if (distance > stats.range * 0.7) {
      const amount = Math.min(distance, stats.speedPerSecond * dt / 1000);
      m.progress = wrap(m.progress + Math.sign(delta) * amount);
    }
    if (m.kind === 'abanderado' || ringDistance(m.progress, s.bus.progress) > stats.range || m.cooldownMs > 0) continue;
    const buffed = s.minions.some((b) => b.hp > 0 && b.kind === 'abanderado' && b.stunnedMs <= 0 && ringDistance(b.progress, m.progress) <= bossConfig.buffRadius);
    hurt(s, stats.damage);
    m.cooldownMs = stats.cooldownMs / (buffed ? bossConfig.buffMultiplier : 1);
  }
}

function spawn(s: BossState) {
  if (s.timeMs < s.nextSpawnMs) return;
  s.nextSpawnMs += bossConfig.spawnEveryMs;
  // Dead actors and their sprites are discarded; repeated farming never grows memory indefinitely.
  s.minions = s.minions.filter((m) => m.hp > 0);
  for (const kind of MINION_KINDS) {
    if (s.minions.filter((m) => m.hp > 0).length >= bossConfig.maxMinions) break;
    s.minions.push({ id: s.nextId++, kind, hp: bossConfig.minions[kind].hp,
      progress: wrap(s.bus.progress + 0.16 + s.rng() * 0.20), cooldownMs: bossConfig.minions[kind].cooldownMs, stunnedMs: 0, attached: false });
  }
}

function busShot(s: BossState, dt: number) {
  s.bus.cooldownMs = Math.max(0, s.bus.cooldownMs - dt);
  if (s.bus.cooldownMs > 0) return;
  const nearest = s.minions.filter((m) => m.hp > 0 && ringDistance(m.progress, s.bus.progress) * bossConfig.pathTiles <= s.balance.bus.basicAttack.rangeTiles)
    .sort((a, b) => ringDistance(a.progress, s.bus.progress) - ringDistance(b.progress, s.bus.progress))[0];
  const target = s.boss.phase === 'vulnerable' && bossExposed(s) ? 'boss' : nearest?.id ?? (bossExposed(s) ? 'boss' : null);
  if (target === null) return;
  s.bus.cooldownMs = s.balance.bus.basicAttack.cooldownMs;
  damageTarget(s, target, s.balance.bus.basicAttack.damage * passiveAttackFactor(s.bus.passive));
  s.events.push({ kind: 'shot', target });
}

/** Fixed substeps give stable telegraphs and hits regardless of render frame rate. */
export function stepBoss(s: BossState, dtMs: number) {
  let remaining = Math.max(0, dtMs);
  while (remaining > 0 && s.outcome === 'playing') {
    const dt = Math.min(50, remaining); remaining -= dt;
    s.timeMs += dt;
    if (s.bus.direction !== 0) s.bus.progress = wrap(s.bus.progress + s.bus.direction * bossConfig.speedPerSecond * passiveSpeed(s.bus.passive) * dt / 1000);
    for (const id of s.deck) s.actionCooldownLeft[id] = Math.max(0, s.actionCooldownLeft[id] - dt);
    landActions(s);
    if (s.boss.stunnedMs > 0) s.boss.stunnedMs = Math.max(0, s.boss.stunnedMs - dt);
    else {
      s.boss.leftMs -= dt;
      if (s.boss.leftMs <= 0) changePhase(s);
    }
    spawn(s); moveMinions(s, dt); busShot(s, dt);
    if (s.bus.hp > 0) s.bus.hp = passiveRepair(s.bus.passive, s.bus.hp, s.bus.maxHp, dt);
    // Defeat wins ties; a destroyed bus cannot clear the boss.
    if (s.bus.hp <= 0) s.outcome = 'defeat';
    else if (s.boss.hp <= 0) {
      s.outcome = 'victory'; s.coins += bossConfig.reward; s.earned += bossConfig.reward;
    }
  }
}

/** Test/demo driver uses exactly the same controls and action rules as the player. */
export function bossBot(s: BossState, actions = true) {
  if (s.hazard && !s.hazard.active && ringDistance(s.bus.progress, s.hazard.progress) < s.hazard.radius + 0.03) {
    const delta = ringDelta(s.hazard.progress, s.bus.progress);
    s.bus.direction = delta === 0 ? 1 : delta > 0 ? 1 : -1;
  } else if (s.bus.direction === 0) s.bus.direction = 1;
  if (!actions) return;
  for (const id of s.deck) {
    const a = s.balance.actions[id];
    const targets = bossActionTargets(s, id);
    const damage = a.kind === 'area_damage' || a.kind === 'single_damage';
    if ((damage && s.boss.phase === 'vulnerable') || targets.some((t) => t !== 'boss')) useBossAction(s, id);
  }
}
