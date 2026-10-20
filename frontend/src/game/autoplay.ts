import type { LevelDef } from './levels';
import { outgoing } from './levels';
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
    if (s.coins < action.cost || s.actionCooldownLeft[actionId] > 0) continue;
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
}

/** Play a level to the end with a strategy and return the summary. */
export function runHeadless(
  level: LevelDef,
  strategy: Strategy,
  opts: SimOptions = {},
  route?: string[],
): RunResult {
  const s = createSim(level, opts);
  if (route) {
    for (let i = 0; i < route.length - 1; i++) {
      if (outgoing(level, route[i]).length > 1) chooseBranch(s, route[i], route[i + 1]);
    }
  }
  const TICK = 100;
  while (s.outcome === 'playing' && s.timeMs < 10 * 60 * 1000) {
    if (strategy === 'greedy') greedyTurn(s);
    step(s, TICK);
    s.events = [];
  }
  return { outcome: s.outcome, timeMs: s.timeMs, hpLeft: Math.round(s.bus.hp), kills: s.kills, coins: s.coins };
}
