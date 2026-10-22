import { describe, expect, it } from 'vitest';
import { cellKey, decorations, footprint, neighborhood, distanceToStreet, GROUND_MARGIN } from './decor';
import { balance } from './balance';
import { levels } from './levels';
import { SCENERY, SCENERY_BY_ID, validateScenery } from './scenery';

describe('catálogo de barrio', () => {
  it('define 20 piezas con medidas enteras y reglas de esquina', () => {
    expect(SCENERY).toHaveLength(20);
    expect(validateScenery()).toEqual([]);
    expect(SCENERY_BY_ID.almacen).toMatchObject({ cols: 1, rows: 2, corner: 'required' });
    expect(SCENERY_BY_ID.comisaria).toMatchObject({ cols: 1, rows: 2 });
    expect(SCENERY_BY_ID.plaza_arbolada).toMatchObject({ cols: 2, rows: 2 });
    expect(SCENERY_BY_ID.casa_roja).toMatchObject({ cols: 1, rows: 1 });
  });
});

describe.each(levels.filter((l) => l.mode !== 'boss'))('barrio completo: $id', (level) => {
  const city = neighborhood(level);
  it('asigna cada cuadrícula a un lote, una calle o un paso peatonal', () => {
    const w = city.bounds.maxCol - city.bounds.minCol, h = city.bounds.maxRow - city.bounds.minRow;
    expect(city.cells.size).toBe(w * h);
    for (let c = city.bounds.minCol; c < city.bounds.maxCol; c++) for (let r = city.bounds.minRow; r < city.bounds.maxRow; r++) {
      expect(city.cells.has(cellKey(c, r))).toBe(true);
    }
  });

  it('no solapa lotes ni ocupa el camino del micro', () => {
    const occupied = new Set<string>();
    for (const [index, d] of city.lots.entries()) {
      expect(Number.isInteger(d.originCol) && Number.isInteger(d.originRow)).toBe(true);
      for (const [c, r] of footprint(d)) {
        const key = cellKey(c, r);
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
        expect(city.cells.get(key)).toEqual({ kind: 'lot', lot: index });
        expect(distanceToStreet(level, c, r)).toBeGreaterThanOrEqual(1);
        if (d.tall) for (const defender of level.defenders) {
          expect(Math.hypot(defender.col - c, defender.row - r)).toBeGreaterThanOrEqual(balance.defenders[defender.type].leashTiles + 0.7);
        }
      }
    }
  });

  it('respeta medidas, rotación y las restricciones de esquina', () => {
    const path = (c: number, r: number) => ['road', 'lane', 'sidewalk'].includes(city.cells.get(cellKey(c, r))?.kind ?? '');
    for (const d of city.lots) {
      const spec = SCENERY_BY_ID[d.kind];
      if (!spec) continue;
      expect([d.cols, d.rows].sort()).toEqual([spec.cols, spec.rows].sort());
      const north = Array.from({ length: d.cols }, (_, i) => path(d.originCol + i, d.originRow - 1)).some(Boolean);
      const south = Array.from({ length: d.cols }, (_, i) => path(d.originCol + i, d.originRow + d.rows)).some(Boolean);
      const west = Array.from({ length: d.rows }, (_, i) => path(d.originCol - 1, d.originRow + i)).some(Boolean);
      const east = Array.from({ length: d.rows }, (_, i) => path(d.originCol + d.cols, d.originRow + i)).some(Boolean);
      const corner = (north && east) || (east && south) || (south && west) || (west && north);
      expect(d.corner).toBe(corner);
      if (spec.corner === 'required') expect(corner).toBe(true);
      if (spec.corner === 'forbidden') expect(corner).toBe(false);
    }
  });

  it('incluye las 20 piezas, plazas y senderos también en el interior', () => {
    const used = new Set(city.lots.map((d) => d.kind));
    for (const spec of SCENERY) expect(used.has(spec.id)).toBe(true);
    expect(city.lots.some((d) => d.kind.startsWith('plaza') && d.col >= 0 && d.col < level.cols && d.row >= 0 && d.row < level.rows)).toBe(true);
    const outside = city.lots.filter((d) => d.col < 0 || d.row < 0 || d.col >= level.cols || d.row >= level.rows);
    expect(outside.length).toBeGreaterThan(GROUND_MARGIN);
    expect(city.lamps.length).toBeGreaterThan(0);
  });

  it('mantiene la misma ciudad al reiniciar el nivel', () => {
    expect(decorations(level)).toEqual(decorations(structuredClone(level)));
  });
});
