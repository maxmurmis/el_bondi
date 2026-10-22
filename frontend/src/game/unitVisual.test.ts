import { describe, expect, it } from 'vitest';
import { createSim } from './sim';
import { levels } from './levels';
import { DEFENDER_IDS } from './balance';
import { defeatAlpha, unitFrame, unitTextureKey, vehicleFrame } from './unitVisual';
import timing from '../data/animation.json';

describe('poses de unidades', () => {
  const actor = () => ({ ...createSim(levels[0]).defenders[0], type: 'barra' as const, id: 0, moving: true });
  it('recorre tres posturas diferentes al caminar y queda quieto al detenerse', () => {
    const d = actor();
    expect([0, 1, 2].map((i) => unitFrame(d, i * timing.walkFrameMs))).toEqual([0, 1, 2]);
    d.moving = false;
    expect(unitFrame(d, 500)).toBe(1);
  });
  it('muestra el lanzamiento después del ataque y lo interrumpe al aturdirse', () => {
    const d = actor(); d.actedAtMs = 1000;
    expect(unitFrame(d, 1100)).toBe(3);
    d.stunnedLeft = 1000;
    expect(unitFrame(d, 1100)).toBe(1);
  });
  it('el sindicalista mantiene el teléfono durante su intervención', () => {
    const d = { ...actor(), type: 'sindicalista' as const, actedAtMs: 1000 };
    expect(unitFrame(d, 1900)).toBe(3);
    expect(unitFrame(d, 2200)).not.toBe(3);
  });
  it('la derrota usa su fotograma y desaparece, sin girar el sprite de caminar', () => {
    const d = { ...actor(), alive: false, defeatedAtMs: 1000 };
    expect(unitFrame(d, 1100)).toBe(4);
    expect(defeatAlpha(d, 1000)).toBe(1);
    expect(defeatAlpha(d, 1000 + timing.defeatFadeMs)).toBe(0);
  });
  it('cada tipo tiene tres claves visuales y el micro recorre tres fotogramas', () => {
    for (const type of DEFENDER_IDS) expect(new Set([0, 1, 2].map((v) => unitTextureKey(type, v))).size).toBe(3);
    expect([0, 1, 2].map((i) => vehicleFrame(i * timing.vehicleFrameMs))).toEqual([0, 1, 2]);
  });
});
