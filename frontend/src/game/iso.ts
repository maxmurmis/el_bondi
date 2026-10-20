export const TILE_W = 64;
export const TILE_H = 32;

/** Convert grid coordinates to screen pixels (isometric 2:1 diamond). */
export function gridToScreen(col: number, row: number, originX: number, originY: number) {
  return {
    x: originX + (col - row) * (TILE_W / 2),
    y: originY + (col + row) * (TILE_H / 2),
  };
}
