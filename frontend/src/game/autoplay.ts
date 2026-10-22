import { bossBot, createBoss, stepBoss } from './boss';
import { balance } from './balance';
import { distance, levels, outgoing, type LevelDef } from './levels';
import {
  applyRunResult,
  applyUpgrades,
  BUS_UPGRADE_IDS,
  unlockAction,
  buyBusUpgrade,
  defaultProgress,
  isLevelUnlocked,
  nextBusCost,
  progression,
  setDeck,
  type Progress,
} from './progression';
import { actionTargets, chooseBranch, createSim, step, useAction, type SimOptions, type SimState } from './sim';

/*
 * Headless players used to balance levels and to guard balance in tests.
 * - idle: never uses actions; forks are random.
 * - greedy: fires every ready, affordable action that hits something worth it.
 */

export type Strategy = 'idle' | 'greedy';

/** Fire every ready, affordable action that is worth it right now. */
export function greedyTurn(s: SimState) {
  for (const actionId of s.deck) {
    const action = s.balance.actions[actionId];
    if (s.coins < action.cost + (action.specialCard ? s.cardTax : 0) || s.actionCooldownLeft[actionId] > 0) continue;
    const targets = actionTargets(s, actionId);
    if (targets.length === 0) continue;
    const isDamage = action.kind === 'area_damage' || action.kind === 'single_damage';
    const value = isDamage
      ? targets.reduce((sum, t) => sum + Math.min(t.effect, t.defender.hp), 0)
      : targets.filter((t) => t.defender.stunnedLeft <= 0).length;
    const worth = isDamage ? value >= action.power * 0.6 : value >= 2 || (action.kind === 'single_stun' && value >= 1);
    if (worth) useAction(s, actionId);
  }
}

export interface RunResult {
  outcome: SimState['outcome'];
  timeMs: number;
  hpLeft: number;
  kills: number;
  coins: number;
  earned: number;
  combatFraction: number;
  maxIdleMs: number;
}

/** Play a level to the end with a strategy and return the summary. */
export function runHeadless(
  level: LevelDef,
  strategy: Strategy,
  opts: SimOptions = {},
  route?: string[],
): RunResult {
  if (level.mode === 'boss') {
    const s = createBoss(opts);
    while (s.outcome === 'playing' && s.timeMs < 10 * 60 * 1000) {
      if (strategy === 'greedy') bossBot(s); else s.bus.direction = 0;
      stepBoss(s, 100); s.events = [];
    }
    return { outcome: s.outcome, timeMs: s.timeMs, hpLeft: Math.round(s.bus.hp), kills: s.kills, coins: s.coins, earned: s.earned, combatFraction: 0, maxIdleMs: 0 };
  }
  const s = createSim(level, opts);
  if (route) {
    for (let i = 0; i < route.length - 1; i++) {
      if (outgoing(level, route[i]).length > 1) chooseBranch(s, route[i], route[i + 1]);
    }
  }
  const TICK = 100;
  let combatMs = 0, idleMs = 0, maxIdleMs = 0;
  while (s.outcome === 'playing' && s.timeMs < 10 * 60 * 1000) {
    if (strategy === 'greedy') greedyTurn(s);
    step(s, TICK);
    if (s.defenders.some((d) => d.alive && d.revealed && distance(d.pos, s.bus.pos) <= s.balance.bus.basicAttack.rangeTiles)) {
      combatMs += TICK; idleMs = 0;
    } else { idleMs += TICK; maxIdleMs = Math.max(maxIdleMs, idleMs); }
    s.events = [];
  }
  return { outcome: s.outcome, timeMs: s.timeMs, hpLeft: Math.round(s.bus.hp), kills: s.kills, coins: s.coins, earned: s.earned, combatFraction: combatMs / s.timeMs, maxIdleMs };
}

/*
 * Campaign simulation: a bot that plays the highest unlocked level with random forks,
 * cashes the payout and spends it on the cheapest purchase. Measures how many runs
 * a whole campaign takes, which is the pacing of the progression.
 */

export interface CampaignResult {
  runs: number;
  runsToClear: number[];
  finished: boolean;
}

function cheapestPurchase(p: Progress): Progress | null {
  const options: Array<{ cost: number; apply: () => Progress }> = [];
  for (const id of BUS_UPGRADE_IDS) {
    const cost = nextBusCost(p, id);
    options.push({ cost, apply: () => buyBusUpgrade(p, id).progress });
  }
  for (const [a, cost] of Object.entries(progression.unlockCosts)) {
    if (!p.unlockedActions.includes(a)) {
      options.push({
        cost,
        apply: () => {
          const next = unlockAction(p, a).progress;
          const replace = a === 'cortar_luz' ? 'jueguitos' : 'coimear_comisario';
          return setDeck(next, next.deck.map((id) => id === replace ? a : id));
        },
      });
    }
  }
  const affordable = options.filter((o) => o.cost <= p.pesos).sort((x, y) => x.cost - y.cost);
  return affordable.length ? affordable[0].apply() : null;
}

export function simulateCampaign(seed: number, maxRuns = 100): CampaignResult {
  let p = defaultProgress();
  const runsToClear: number[] = [];
  for (let run = 1; run <= maxRuns; run++) {
    let levelIndex = 0;
    while (levelIndex + 1 < levels.length && isLevelUnlocked(p, levelIndex + 1)) levelIndex++;
    const r = runHeadless(levels[levelIndex], 'greedy', { seed: seed * 1000 + run, balance: applyUpgrades(balance, p), deck: p.deck });
    const before = p.clearedLevels.length;
    p = applyRunResult(p, levelIndex, r.outcome, r.earned).progress;
    if (p.clearedLevels.length > before) runsToClear.push(run);
    if (p.clearedLevels.length === levels.length) return { runs: run, runsToClear, finished: true };
    for (let next = cheapestPurchase(p); next; next = cheapestPurchase(p)) p = next;
  }
  return { runs: maxRuns, runsToClear, finished: false };
}
