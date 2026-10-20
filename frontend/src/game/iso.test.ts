import { describe, expect, it } from 'vitest';
import { gridToScreen, TILE_H, TILE_W } from './iso';

describe('gridToScreen', () => {
  it('ubica el origen en el origen', () => {
    expect(gridToScreen(0, 0, 100, 50)).toEqual({ x: 100, y: 50 });
  });

  it('una columna mueve medio tile a la derecha y abajo', () => {
    expect(gridToScreen(1, 0, 0, 0)).toEqual({ x: TILE_W / 2, y: TILE_H / 2 });
  });

  it('una fila mueve medio tile a la izquierda y abajo', () => {
    expect(gridToScreen(0, 1, 0, 0)).toEqual({ x: -TILE_W / 2, y: TILE_H / 2 });
  });
});
