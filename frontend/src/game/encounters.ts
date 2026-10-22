import raw from '../data/encounters.json';
import type { DefenderId } from './balance';

/**
 * Special street encounters replace a regular defender at a vetted level position. This keeps
 * every encounter on an existing legal lot, without putting a new actor over a traversable tile.
 */
export const specialEncounters = raw as Record<string, Array<{ index: number; type: DefenderId }>>;

export function encounterType(levelId: string, index: number, fallback: DefenderId): DefenderId {
  return specialEncounters[levelId]?.find((entry) => entry.index === index)?.type ?? fallback;
}
