import raw from '../data/balance.json';

export type DefenderId = 'barra' | 'lider' | 'sindicalista' | 'musicalizador' | 'balconero' | 'trapito' | 'cordon' | 'loco_palo';

export const DEFENDER_IDS: DefenderId[] = ['barra', 'lider', 'sindicalista', 'musicalizador', 'balconero', 'trapito', 'cordon', 'loco_palo'];

export interface DefenderStats {
  name: string;
  hp: number;
  damage: number;
  rangeTiles: number;
  cooldownMs: number;
  reward: number;
  /** Movement speed while chasing; wandering goes at half. */
  speedTilesPerSec: number;
  /** Max distance from home. 0 means it never moves. */
  leashTiles: number;
  /** The defender appears when the bus gets this close to its home. */
  revealTiles: number;
  slowFactor?: number;
  buffMultiplier?: number;
  /** A one-shot melee unit steals from the run wallet instead of dealing hull damage. */
  stealCoins?: number;
  /** A roadblock halts the bus and prevents calling exterior reinforcements while nearby. */
  roadblock?: boolean;
}

/**
 * How an action resolves:
 * - area_damage: every defender within radius of the bus takes power × coefficient.
 * - single_damage: the defender within radius with the highest effect takes it.
 * - area_stun / single_stun: same targeting, but power is a stun duration in ms.
 */
export type ActionKind = 'area_damage' | 'single_damage' | 'area_stun' | 'single_stun';

export const ACTION_KINDS: ActionKind[] = ['area_damage', 'single_damage', 'area_stun', 'single_stun'];

export interface ActionStats {
  name: string;
  kind: ActionKind;
  cost: number;
  cooldownMs: number;
  power: number;
  radiusTiles: number;
  /** Time from use to effect, matching the animation. Targets are fixed at use time. */
  delayMs: number;
  /** Bounded squads prevent reinforcements from clearing an entire crowd at once. */
  maxTargets?: number;
  /** Extra coins added to every special-card use after a failed Channel van QTE. */
  specialCard?: boolean;
}

export interface Balance {
  bus: {
    maxHp: number;
    /** Fraction of incoming damage the bus ignores, 0–1. */
    armor: number;
    speedTilesPerSec: number;
    basicAttack: { damage: number; rangeTiles: number; cooldownMs: number };
  };
  defenders: Record<DefenderId, DefenderStats>;
  actions: Record<string, ActionStats>;
  coefficients: Record<string, Record<DefenderId, number>>;
  deckSize: number;
  defaultDeck: string[];
}

/** Return the list of problems in a balance table; empty means valid. */
export function validateBalance(b: Balance): string[] {
  const problems: string[] = [];
  for (const d of DEFENDER_IDS) {
    if (!b.defenders[d]) problems.push(`defensor ${d} sin stats`);
  }
  for (const [actionId, action] of Object.entries(b.actions)) {
    if (action.maxTargets !== undefined && (!Number.isInteger(action.maxTargets) || action.maxTargets < 1)) problems.push(`acción ${actionId} con maxTargets inválido`);
    if (!ACTION_KINDS.includes(action.kind)) problems.push(`acción ${actionId} con kind inválido`);
    const row = b.coefficients[actionId];
    if (!row) {
      problems.push(`acción ${actionId} sin coeficientes`);
      continue;
    }
    for (const d of DEFENDER_IDS) {
      const c = row[d];
      if (typeof c !== 'number' || c < 0) problems.push(`coeficiente inválido ${actionId}×${d}`);
    }
  }
  for (const actionId of Object.keys(b.coefficients)) {
    if (!b.actions[actionId]) problems.push(`coeficientes de acción inexistente ${actionId}`);
  }
  if (b.deckSize > Object.keys(b.actions).length) problems.push('deckSize mayor que las acciones');
  if (b.defaultDeck.length !== b.deckSize) problems.push('defaultDeck no tiene deckSize acciones');
  for (const a of b.defaultDeck) {
    if (!b.actions[a]) problems.push(`defaultDeck con acción inexistente ${a}`);
  }
  return problems;
}

/** Return the effect of an action on a defender: action power × coefficient. */
export function actionEffect(b: Balance, actionId: string, defender: DefenderId): number {
  const action = b.actions[actionId];
  if (!action) throw new Error(`acción desconocida: ${actionId}`);
  return action.power * b.coefficients[actionId][defender];
}

export const balance = raw as Balance;
