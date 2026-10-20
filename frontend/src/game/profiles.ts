import { balance } from './balance';
import { defaultProgress, progression, type Progress } from './progression';

/*
 * Reference accounts for balancing: a fresh player, one with a few runs, and a maxed one.
 * Used by the balance report and the difficulty-curve tests.
 */

const all = Object.keys(balance.actions);

function profile(busLevel: number, actionLevel: number, deck: string[]): Progress {
  const p = defaultProgress();
  return {
    ...p,
    unlockedActions: all,
    actionLevels: Object.fromEntries(all.map((a) => [a, actionLevel])),
    busLevels: { vida: busLevel, blindaje: busLevel, ataque: busLevel },
    deck,
  };
}

export const PROFILES: Record<string, Progress> = {
  nuevo: defaultProgress(),
  medio: profile(2, 2, ['bajar_hinchas', 'refuerzos', 'coimear_comisario', 'cortar_luz']),
  maximo: profile(progression.busUpgrades.vida.costs.length, progression.actionUpgrades.maxLevel, ['bajar_hinchas', 'refuerzos', 'coimear_comisario', 'cortar_luz']),
};
