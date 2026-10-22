import { describe, expect, it } from 'vitest';
import { runHeadless, simulateCampaign } from './autoplay';
import { balance } from './balance';
import { allRoutes, levels } from './levels';
import { applyUpgrades, type Progress } from './progression';
import { PROFILES } from './profiles';

/*
 * Balance guards. They fail when a change to balance.json, levels.json or progression.json
 * breaks the intended difficulty curve. Change the numbers here on purpose, never to make a red go away.
 */

function winsByRoute(levelIndex: number, profile: Progress | 'idle') {
  const level = levels[levelIndex];
  return allRoutes(level).map((route) => {
    const r =
      profile === 'idle'
        ? runHeadless(level, 'idle', { seed: 1 }, route)
        : runHeadless(level, 'greedy', { seed: 1, balance: applyUpgrades(balance, profile), deck: profile.deck }, route);
    return r.outcome === 'victory';
  });
}

const count = (xs: boolean[]) => xs.filter(Boolean).length;

describe('curva de dificultad por nivel', () => {
  it('nivel 1: se gana sin usar acciones (tutorial)', () => {
    expect(winsByRoute(0, 'idle').every(Boolean)).toBe(true);
  });

  it('nivel 2: una cuenta nueva pierde en alguna ruta; una cuenta media gana en todas', () => {
    expect(winsByRoute(1, PROFILES.nuevo).some((w) => !w)).toBe(true);
    expect(winsByRoute(1, PROFILES.medio).every(Boolean)).toBe(true);
  });

  it('nivel 3: una cuenta nueva no gana; una media gana en la mitad o más; una al máximo gana siempre', () => {
    expect(count(winsByRoute(2, PROFILES.nuevo))).toBe(0);
    const medio = winsByRoute(2, PROFILES.medio);
    expect(count(medio)).toBeGreaterThanOrEqual(medio.length / 2);
    expect(winsByRoute(2, PROFILES.maximo).every(Boolean)).toBe(true);
  });
});

describe('ritmo de la campaña', () => {
  const campaigns = Array.from({ length: 10 }, (_, i) => simulateCampaign(i + 1));
  const avg = (i: number) => campaigns.reduce((sum, c) => sum + c.runsToClear[i], 0) / campaigns.length;

  it('el bot termina la campaña', () => {
    expect(campaigns.every((c) => c.finished)).toBe(true);
  });

  it('cada nivel lleva más partidas que el anterior, y el último entre 6 y 25', () => {
    expect(avg(1)).toBeGreaterThan(avg(0));
    expect(avg(2)).toBeGreaterThan(avg(1));
    expect(avg(2)).toBeGreaterThanOrEqual(6);
    expect(avg(2)).toBeLessThanOrEqual(25);
  });
});


describe('encuentros continuos', () => {
  it('todas las rutas ofrecen blancos frecuentes sin pausas de más de nueve segundos', () => {
    levels.forEach((level, i) => {
      for (const route of allRoutes(level)) {
        const r = runHeadless(level, 'greedy', { seed: 1, balance: applyUpgrades(balance, PROFILES.medio), deck: PROFILES.medio.deck }, route);
        expect(r.maxIdleMs, `${level.id}: ${route.join('→')}`).toBeLessThanOrEqual(9000);
        expect(r.combatFraction).toBeGreaterThanOrEqual(i === 0 ? 0.35 : 0.6);
      }
    });
  });
});
