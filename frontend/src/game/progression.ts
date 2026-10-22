import raw from '../data/progression.json';
import { balance as defaultBalance, type Balance, type DefenderId } from './balance';
import { levels } from './levels';
import type { Outcome } from './sim';

/*
 * Progress between runs. Pure functions: every change returns a new Progress.
 *
 *   run ends ──▶ applyRunResult (pays pesos, marks level cleared)
 *   shop     ──▶ buyBusUpgrade · buyActionLevel · unlockAction
 *   run starts ─▶ applyUpgrades(balance, progress) ──▶ createSim(level, { balance })
 */

export type BusUpgradeId = 'vida' | 'blindaje' | 'ataque';
export const BUS_UPGRADE_IDS: BusUpgradeId[] = ['vida', 'blindaje', 'ataque'];

export interface ProgressionConfig {
  currency: { name: string; symbol: string };
  startingActions: string[];
  unlockCosts: Record<string, number>;
  busUpgrades: Record<BusUpgradeId, { name: string; description: string; perLevel: number; baseCost: number; costMultiplier: number }>;
  /** Buying a card arms it for one coming run. Its in-run cost is still paid on every use. */
  specialCardCosts: Record<string, number>;
  actionUpgrades: {
    maxLevel: number;
    powerPerLevel: number;
    costReductionPerLevel: number;
    cooldownReductionPerLevel: number;
    costs: number[];
  };
  payout: { victoryMultiplier: number; defeatMultiplier: number; firstClearBonus: number[] };
}

export const progression = raw as ProgressionConfig;

export interface Progress {
  version: 1;
  /** Migration marker: grant the initial pack once, never refill cards on every reload. */
  starterDeckGranted: boolean;
  pesos: number;
  clearedLevels: string[];
  unlockedActions: string[];
  /** Level of each unlocked action, starting at 1. */
  actionLevels: Record<string, number>;
  /** Level of each bus upgrade, starting at 0. */
  busLevels: Record<BusUpgradeId, number>;
  /** Special cards bought in the workshop for the next trip only. Cleared after the trip. */
  loadedActions: string[];
  deck: string[];
}

export type PurchaseResult = 'ok' | 'no_money' | 'max_level' | 'locked' | 'already_unlocked' | 'unknown';

export function defaultProgress(cfg: ProgressionConfig = progression): Progress {
  return {
    version: 1,
    starterDeckGranted: true,
    pesos: 0,
    clearedLevels: [],
    unlockedActions: [...cfg.startingActions],
    actionLevels: Object.fromEntries(cfg.startingActions.map((a) => [a, 1])),
    busLevels: { vida: 0, blindaje: 0, ataque: 0 },
    loadedActions: [...defaultBalance.defaultDeck],
    deck: [...defaultBalance.defaultDeck],
  };
}

/** Return the list of problems in the progression config; empty means valid. */
export function validateProgression(cfg: ProgressionConfig = progression, b: Balance = defaultBalance): string[] {
  const problems: string[] = [];
  const actions = Object.keys(b.actions);
  if (cfg.startingActions.length < b.deckSize) problems.push('startingActions no alcanza para un mazo');
  for (const a of cfg.startingActions) if (!b.actions[a]) problems.push(`startingActions con acción inexistente ${a}`);
  for (const a of actions) {
    const starts = cfg.startingActions.includes(a);
    const buyable = cfg.unlockCosts[a] !== undefined;
    if (starts === buyable) problems.push(`la acción ${a} debe estar en startingActions o en unlockCosts, no en los dos ni en ninguno`);
  }
  for (const id of BUS_UPGRADE_IDS) {
    const upgrade = cfg.busUpgrades[id];
    if (!upgrade) problems.push(`falta la mejora de bondi ${id}`);
    else if (upgrade.baseCost <= 0 || upgrade.costMultiplier <= 1) problems.push(`costo exponencial inválido para ${id}`);
  }
  if (cfg.actionUpgrades.costs.length !== cfg.actionUpgrades.maxLevel - 1) problems.push('actionUpgrades.costs debe tener maxLevel - 1 precios');
  if (cfg.busUpgrades.blindaje.perLevel <= 0) problems.push('blindaje debe crecer por nivel');
  if (cfg.payout.firstClearBonus.length !== levels.length) problems.push('firstClearBonus debe tener un valor por nivel');
  return problems;
}

/** Read progress from storage. Corrupt or missing data yields a fresh progress. */
export function loadProgress(storage: Pick<Storage, 'getItem'> | undefined, key = 'el_bondi_progress'): Progress {
  const fresh = defaultProgress();
  try {
    const text = storage?.getItem(key);
    if (!text) return fresh;
    const p = JSON.parse(text) as Partial<Progress>;
    if (p.version !== 1) return fresh;
    const unlocked = (p.unlockedActions ?? []).filter((a) => defaultBalance.actions[a]);
    for (const a of fresh.unlockedActions) if (!unlocked.includes(a)) unlocked.push(a);
    const actionLevels: Record<string, number> = {};
    for (const a of unlocked) {
      const lvl = Number(p.actionLevels?.[a] ?? 1);
      actionLevels[a] = Math.min(progression.actionUpgrades.maxLevel, Math.max(1, Math.floor(lvl) || 1));
    }
    const busLevels = { ...fresh.busLevels };
    for (const id of BUS_UPGRADE_IDS) {
      const lvl = Math.floor(Number(p.busLevels?.[id] ?? 0)) || 0;
      busLevels[id] = Math.max(0, lvl);
    }
    // Existing accounts stranded by the previous empty-deck flow get the same starter pack.
    // Once a round has been completed, empty cards still mean a workshop reload is required.
    const needsStarter = p.starterDeckGranted !== true && !(p.clearedLevels?.length) && !(p.loadedActions?.length) && (p.deck ?? []).every((a) => !!defaultBalance.actions[a]);
    const loadedActions = [...new Set((needsStarter ? fresh.loadedActions : p.loadedActions ?? []).filter((a) => unlocked.includes(a)))];
    const deck = (needsStarter ? fresh.deck : p.deck ?? []).filter((a) => loadedActions.includes(a));
    return {
      version: 1,
      starterDeckGranted: true,
      // `dollars` is the field name saved before the currency became pesos.
      pesos: Math.max(0, Math.floor(Number(p.pesos ?? (p as { dollars?: number }).dollars) || 0)),
      clearedLevels: (p.clearedLevels ?? []).filter((id) => levels.some((l) => l.id === id)),
      unlockedActions: unlocked,
      actionLevels,
      busLevels,
      loadedActions,
      deck: new Set(deck).size === defaultBalance.deckSize ? deck : [],
    };
  } catch {
    return fresh;
  }
}

export function saveProgress(storage: Pick<Storage, 'setItem'> | undefined, p: Progress, key = 'el_bondi_progress') {
  try {
    storage?.setItem(key, JSON.stringify(p));
  } catch {
    // Storage blocked or full: progress lives only in memory for this session.
  }
}

export function isLevelUnlocked(p: Progress, levelIndex: number): boolean {
  return levelIndex === 0 || p.clearedLevels.includes(levels[levelIndex - 1]?.id);
}

/** Fixed upgrades never cap: every level costs exponentially more than the prior one. */
export function nextBusCost(p: Progress, id: BusUpgradeId): number {
  const upgrade = progression.busUpgrades[id];
  return Math.round(upgrade.baseCost * Math.pow(upgrade.costMultiplier, p.busLevels[id]));
}

/** Return the price of the next level of an action, or null if locked or at max level. */
export function nextActionCost(p: Progress, actionId: string): number | null {
  const lvl = p.actionLevels[actionId];
  if (lvl === undefined) return null;
  return progression.actionUpgrades.costs[lvl - 1] ?? null;
}

export function buyBusUpgrade(p: Progress, id: BusUpgradeId): { progress: Progress; result: PurchaseResult } {
  if (!progression.busUpgrades[id]) return { progress: p, result: 'unknown' };
  const cost = nextBusCost(p, id);
  if (p.pesos < cost) return { progress: p, result: 'no_money' };
  return {
    progress: { ...p, pesos: p.pesos - cost, busLevels: { ...p.busLevels, [id]: p.busLevels[id] + 1 } },
    result: 'ok',
  };
}

/** Buy a special card in the workshop. It remains available only for the upcoming run. */
export function buyActionCard(p: Progress, actionId: string): { progress: Progress; result: PurchaseResult } {
  const cost = progression.specialCardCosts[actionId];
  if (!defaultBalance.actions[actionId] || cost === undefined) return { progress: p, result: 'unknown' };
  if (p.loadedActions.includes(actionId)) return { progress: p, result: 'already_unlocked' };
  if (p.pesos < cost) return { progress: p, result: 'no_money' };
  return { progress: { ...p, pesos: p.pesos - cost, loadedActions: [...p.loadedActions, actionId] }, result: 'ok' };
}

export function buyActionLevel(p: Progress, actionId: string): { progress: Progress; result: PurchaseResult } {
  if (!defaultBalance.actions[actionId]) return { progress: p, result: 'unknown' };
  if (!p.unlockedActions.includes(actionId)) return { progress: p, result: 'locked' };
  const cost = nextActionCost(p, actionId);
  if (cost === null) return { progress: p, result: 'max_level' };
  if (p.pesos < cost) return { progress: p, result: 'no_money' };
  return {
    progress: { ...p, pesos: p.pesos - cost, actionLevels: { ...p.actionLevels, [actionId]: p.actionLevels[actionId] + 1 } },
    result: 'ok',
  };
}

export function unlockAction(p: Progress, actionId: string): { progress: Progress; result: PurchaseResult } {
  const cost = progression.unlockCosts[actionId];
  if (cost === undefined) return { progress: p, result: p.unlockedActions.includes(actionId) ? 'already_unlocked' : 'unknown' };
  if (p.unlockedActions.includes(actionId)) return { progress: p, result: 'already_unlocked' };
  if (p.pesos < cost) return { progress: p, result: 'no_money' };
  return {
    progress: {
      ...p,
      pesos: p.pesos - cost,
      unlockedActions: [...p.unlockedActions, actionId],
      actionLevels: { ...p.actionLevels, [actionId]: 1 },
    },
    result: 'ok',
  };
}

/** Replace the deck. Returns the same progress if the deck is not valid. */
export function setDeck(p: Progress, deck: string[]): Progress {
  const valid = deck.length === defaultBalance.deckSize && new Set(deck).size === deck.length && deck.every((a) => p.loadedActions.includes(a));
  return valid ? { ...p, deck: [...deck] } : p;
}

/** Return a copy of the balance with the player's upgrades applied. */
export function applyUpgrades(b: Balance, p: Progress): Balance {
  const out = structuredClone(b);
  const bu = progression.busUpgrades;
  out.bus.maxHp = Math.round(b.bus.maxHp * (1 + bu.vida.perLevel * p.busLevels.vida));
  out.bus.armor = Math.min(0.9, b.bus.armor + bu.blindaje.perLevel * p.busLevels.blindaje);
  out.bus.basicAttack.damage = b.bus.basicAttack.damage * (1 + bu.ataque.perLevel * p.busLevels.ataque);
  for (const [id, action] of Object.entries(out.actions)) {
    const extra = Math.max(0, (p.actionLevels[id] ?? 1) - 1);
    const upgrades = progression.actionUpgrades;
    action.power *= 1 + upgrades.powerPerLevel * extra;
    action.cost = Math.max(1, Math.round(action.cost * (1 - upgrades.costReductionPerLevel * extra)));
    action.cooldownMs = Math.round(action.cooldownMs * (1 - upgrades.cooldownReductionPerLevel * extra));
  }
  // Offensive squads mirror Ataque; their card upgrades improve cost/cadence.
  for (const id of ['bajar_hinchas', 'refuerzos']) {
    out.actions[id].power = out.bus.basicAttack.damage;
    for (const defender of Object.keys(out.defenders) as DefenderId[]) out.coefficients[id][defender] = 1;
  }
  return out;
}

export interface RunPayout {
  pesos: number;
  firstClear: boolean;
}

/** Return what a finished run pays: earned coins × multiplier, plus a one-time bonus on first clear. */
export function runPayout(p: Progress, levelIndex: number, outcome: Outcome, earned: number): RunPayout {
  const cfg = progression.payout;
  const win = outcome === 'victory';
  const firstClear = win && !p.clearedLevels.includes(levels[levelIndex].id);
  const base = Math.floor(earned * (win ? cfg.victoryMultiplier : cfg.defeatMultiplier));
  return { pesos: base + (firstClear ? cfg.firstClearBonus[levelIndex] : 0), firstClear };
}

export function applyRunResult(p: Progress, levelIndex: number, outcome: Outcome, earned: number): { progress: Progress; payout: RunPayout } {
  const payout = runPayout(p, levelIndex, outcome, earned);
  const id = levels[levelIndex].id;
  const cleared = outcome === 'victory' && !p.clearedLevels.includes(id) ? [...p.clearedLevels, id] : p.clearedLevels;
  return { progress: { ...p, pesos: p.pesos + payout.pesos, clearedLevels: cleared, loadedActions: [], deck: [] }, payout };
}
