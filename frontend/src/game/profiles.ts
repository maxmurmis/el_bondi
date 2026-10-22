import { balance } from './balance';
import { defaultProgress, type Progress } from './progression';

/*
 * Reference accounts for balancing: a fresh player, one with a few runs, and a maxed one.
 * Used by the balance report and the difficulty-curve tests.
 */

const all = Object.keys(balance.actions);

function profile(busLevel: number, deck: string[]): Progress {
  const p = defaultProgress();
  return {
    ...p,
    unlockedActions: all,
    actionLevels: Object.fromEntries(all.map((a) => [a, 1])),
    busLevels: { vida: busLevel, blindaje: busLevel, ataque: busLevel },
    loadedActions: deck,
    deck,
  };
}

export const PROFILES: Record<string, Progress> = {
  nuevo: defaultProgress(),
  medio: profile(3, ['bajar_hinchas', 'refuerzos', 'coimear_comisario', 'cortar_luz']),
  maximo: profile(8, ['bajar_hinchas', 'refuerzos', 'coimear_comisario', 'cortar_luz']),
};
