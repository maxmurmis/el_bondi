import { describe, expect, it } from 'vitest';
import { decorations, distanceToStreet, GROUND_MARGIN } from './decor';
import { levels } from './levels';

describe('decorations', () => {
  it.each(levels.map((l) => [l.id, l] as const))('%s: nada tapa la calle ni a un defensor', (_id, level) => {
    for (const d of decorations(level)) {
      if (d.kind === 'bombonera') continue;
      if (d.kind === 'farol') {
        expect(distanceToStreet(level, d.col, d.row)).toBeGreaterThanOrEqual(1);
        for (const def of level.defenders) expect(Math.hypot(def.col - d.col, def.row - d.row)).toBeGreaterThanOrEqual(1.5);
        continue;
      }
      for (const [dc, dr] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
        expect(distanceToStreet(level, d.col + dc, d.row + dr)).toBeGreaterThanOrEqual(2);
      }
      for (const def of level.defenders) expect(Math.hypot(def.col - d.col, def.row - d.row)).toBeGreaterThanOrEqual(2.5);
    }
  });

  it.each(levels.map((l) => [l.id, l] as const))('%s: las casas no se pisan entre sí', (_id, level) => {
    const houses = decorations(level).filter((d) => d.kind.startsWith('casa'));
    const lots = new Set(houses.map((h) => `${h.col},${h.row}`));
    expect(lots.size).toBe(houses.length);
    for (const h of houses) expect(Math.abs((h.col - 0.5) % 2) + Math.abs((h.row - 0.5) % 2)).toBe(0);
  });

  it.each(levels.map((l) => [l.id, l] as const))('%s: hay casas también fuera de la grilla, para que el borde no quede vacío', (_id, level) => {
    const outside = decorations(level).filter((d) => d.kind.startsWith('casa') && (d.col < 0 || d.row < 0 || d.col > level.cols || d.row > level.rows));
    expect(outside.length).toBeGreaterThan(GROUND_MARGIN);
  });

  it('es estable: el mismo nivel da la misma decoración', () => {
    expect(decorations(levels[0])).toEqual(decorations(levels[0]));
  });
});
