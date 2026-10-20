import raw from '../data/fondos.json';

/**
 * Background sets for the menu screens. Add a key here (and its PNG in assetSpecs.ts) and the
 * game starts picking it at random. Keys whose PNG is missing are skipped.
 */
export const fondos = raw as { menu: string[] };

/** Pick one available background with a random number in [0, 1), or undefined if none is available. */
export function pickFondo(keys: string[], available: (key: string) => boolean, rnd: number): string | undefined {
  const usable = keys.filter(available);
  return usable.length ? usable[Math.min(usable.length - 1, Math.floor(rnd * usable.length))] : undefined;
}
