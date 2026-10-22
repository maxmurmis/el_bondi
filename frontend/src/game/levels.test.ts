import { describe, expect, it } from 'vitest';
import { allRoutes, levels, routeLength, validateLevel, type LevelDef } from './levels';

const routeLevels = levels.filter((l) => l.mode !== 'boss');

describe('levels.json', () => {
  it('tiene al menos 3 niveles', () => {
    expect(levels.length).toBeGreaterThanOrEqual(3);
  });

  it.each(levels.map((l) => [l.id, l] as const))('%s es válido', (_id, level) => {
    expect(validateLevel(level)).toEqual([]);
  });

  it('cada nivel tiene al menos una bifurcación', () => {
    for (const level of routeLevels) expect(allRoutes(level).length).toBeGreaterThan(1);
  });

  it('cada nivel es más largo y tiene más defensores que el anterior', () => {
    for (let i = 1; i < routeLevels.length; i++) {
      const longest = (l: LevelDef) => Math.max(...allRoutes(l).map((r) => routeLength(l, r)));
      expect(longest(routeLevels[i])).toBeGreaterThan(longest(routeLevels[i - 1]));
      expect(routeLevels[i].defenders.length).toBeGreaterThan(routeLevels[i - 1].defenders.length);
    }
  });

  it('cada nivel suma al menos un tipo de defensor nuevo', () => {
    const seen = new Set<string>();
    for (const level of routeLevels) {
      const types = new Set(level.defenders.map((d) => d.type));
      expect([...types].some((t) => !seen.has(t))).toBe(true);
      types.forEach((t) => seen.add(t));
    }
  });
});

describe('validateLevel', () => {
  const base: LevelDef = {
    id: 't',
    name: 't',
    description: '',
    cols: 10,
    rows: 10,
    difficulty: { hpMultiplier: 1, damageMultiplier: 1 },
    nodes: { s: [0, 0], e: [5, 0] },
    edges: [['s', 'e']],
    start: 's',
    exit: 'e',
    defenders: [{ type: 'barra', col: 2, row: 2 }],
    map: { x: 0, y: 0 },
  };

  it('acepta un nivel mínimo', () => {
    expect(validateLevel(base)).toEqual([]);
  });

  it('rechaza un defensor sobre el camino', () => {
    const l = { ...base, defenders: [{ type: 'barra' as const, col: 2, row: 0 }] };
    expect(validateLevel(l)[0]).toContain('sobre el camino');
  });

  it('rechaza un tramo en diagonal', () => {
    const l = { ...base, nodes: { s: [0, 0] as [number, number], e: [5, 5] as [number, number] } };
    expect(validateLevel(l)).toContain('tramo s-e no es recto en la grilla');
  });
});
