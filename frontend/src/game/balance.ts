import raw from '../data/balance.json';

export type DefenderId = 'barra' | 'lider' | 'sindicalista' | 'musicalizador';

export interface DefenderStats {
  name: string;
  hp: number;
  damage: number;
  rangeTiles: number;
  cooldownMs: number;
  reward: number;
  slowFactor?: number;
  buffMultiplier?: number;
}

export interface ActionStats {
  name: string;
  cost: number;
  cooldownMs: number;
  power: number;
}

export interface Balance {
  bus: {
    maxHp: number;
    speedTilesPerSec: number;
    basicAttack: { damage: number; rangeTiles: number; cooldownMs: number };
  };
  defenders: Record<DefenderId, DefenderStats>;
  actions: Record<string, ActionStats>;
  coefficients: Record<string, Record<DefenderId, number>>;
  deckSize: number;
}

export const DEFENDER_IDS: DefenderId[] = ['barra', 'lider', 'sindicalista', 'musicalizador'];

/** Return the list of problems in a balance table; empty means valid. */
export function validateBalance(b: Balance): string[] {
  const problems: string[] = [];
  for (const actionId of Object.keys(b.actions)) {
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
  return problems;
}

/** Return the effect of an action on a defender: action power × coefficient. */
export function actionEffect(b: Balance, actionId: string, defender: DefenderId): number {
  const action = b.actions[actionId];
  if (!action) throw new Error(`acción desconocida: ${actionId}`);
  return action.power * b.coefficients[actionId][defender];
}

export const balance = raw as Balance;
