import { describe, expect, it } from 'vitest';
import { decorations, distanceToStreet } from './decor';
import { levels } from './levels';

describe('decorations', () => {
  it.each(levels.map((l) => [l.id, l] as const))('%s: nada tapa la calle ni a un defensor', (_id, level) => {
    for (const d of decorations(level)) {
      expect(distanceToStreet(level, d.col, d.row)).toBeGreaterThanOrEqual(d.kind === 'farol' ? 1 : 2.5);
      for (const def of level.defenders) expect(Math.hypot(def.col - d.col, def.row - d.row)).toBeGreaterThanOrEqual(2);
    }
  });

  it('es estable: el mismo nivel da la misma decoración', () => {
    expect(decorations(levels[0])).toEqual(decorations(levels[0]));
  });
});
