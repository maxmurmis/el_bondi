import { describe, expect, it } from 'vitest';
import { ASSET_BY_KEY } from '../assetSpecs';
import { fondos, pickFondo } from './fondos';

describe('fondos del menú', () => {
  it('cada fondo del conjunto es un asset conocido de 1280×720', () => {
    expect(fondos.menu.length).toBeGreaterThan(0);
    for (const key of fondos.menu) expect(ASSET_BY_KEY[key]).toMatchObject({ width: 1280, height: 720 });
  });

  it('elige al azar entre los que existen y saltea los que faltan', () => {
    const keys = ['a', 'b', 'c'];
    const has = (k: string) => k !== 'b';
    expect(pickFondo(keys, has, 0)).toBe('a');
    expect(pickFondo(keys, has, 0.99)).toBe('c');
    expect(pickFondo(keys, () => false, 0.5)).toBeUndefined();
  });
});
