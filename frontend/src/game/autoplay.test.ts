import { describe, expect, it } from 'vitest';
import { runHeadless } from './autoplay';
import { allRoutes, levels } from './levels';

/*
 * Balance guards. They fail when a change to balance.json or levels.json breaks the
 * intended difficulty curve. Change the numbers here on purpose, never to make a red go away.
 */

function winsByRoute(levelIndex: number, strategy: 'idle' | 'greedy') {
  const level = levels[levelIndex];
  return allRoutes(level).map((route) => runHeadless(level, strategy, { seed: 1 }, route).outcome === 'victory');
}

describe('curva de dificultad', () => {
  it('nivel 1: se gana sin usar acciones (tutorial)', () => {
    expect(winsByRoute(0, 'idle').every(Boolean)).toBe(true);
  });

  it('nivel 2: sin acciones se pierde en alguna ruta; con acciones se gana en la mayoría', () => {
    expect(winsByRoute(1, 'idle').some((w) => !w)).toBe(true);
    const greedy = winsByRoute(1, 'greedy');
    expect(greedy.filter(Boolean).length).toBeGreaterThan(greedy.length / 2);
  });

  it('nivel 3: sin acciones no se gana nunca; con acciones hay rutas ganables', () => {
    expect(winsByRoute(2, 'idle').some(Boolean)).toBe(false);
    expect(winsByRoute(2, 'greedy').some(Boolean)).toBe(true);
  });
});
