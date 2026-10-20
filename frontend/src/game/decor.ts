import { distanceToSegment, nodePoint, type LevelDef } from './levels';
import { createRng } from './rng';

/** Scenery placed around the street. Pure and seeded, so a level always looks the same. */

export type DecorKind = 'casa_1' | 'casa_2' | 'casa_3' | 'farol' | 'bombonera';

export interface Decor {
  kind: DecorKind;
  /** Center of the footprint, in grid units. A house covers a 2×2 lot; a lamp, one tile. */
  col: number;
  row: number;
  /** Houses only: true when the street is on the +col side, so the sprite mirrors to show its door. */
  flip?: boolean;
}

/** Tiles of ground drawn past each edge of the level grid, so the screen never shows empty void. */
export const GROUND_MARGIN = 20;

const HOUSES: DecorKind[] = ['casa_1', 'casa_2', 'casa_3'];

export function distanceToStreet(level: LevelDef, col: number, row: number): number {
  let best = Infinity;
  for (const [from, to] of level.edges) {
    best = Math.min(best, distanceToSegment({ x: col, y: row }, nodePoint(level, from), nodePoint(level, to)));
  }
  return best;
}

export function isStreet(level: LevelDef, col: number, row: number): boolean {
  return distanceToStreet(level, col, row) < 0.5;
}

/** Decorative side streets past the grid edge, every 8 tiles, so the outskirts read as city blocks. */
export function isAlley(level: LevelDef, col: number, row: number): boolean {
  const inGrid = col >= 0 && row >= 0 && col < level.cols && row < level.rows;
  if (inGrid) return false;
  const block = (v: number) => Math.floor((v + GROUND_MARGIN) / 2) % 4 === 3;
  return block(col) || block(row);
}

/*
 * Houses sit on a lattice of 2×2 lots that covers the level plus GROUND_MARGIN, like city blocks.
 * A lot is built when its four tiles keep a sidewalk tile between them and the street.
 * The sidewalk gets lamps. The sprite's door faces whichever side the street is closer to.
 * Past the grid, side streets (isAlley) cut the lots into blocks.
 *
 *        street ─────────────
 *        sidewalk  · farol ·      distance 1
 *        ┌──┬──┐ ┌──┬──┐         distance ≥ 2: lots
 *        └──┴──┘ └──┴──┘
 */
export function decorations(level: LevelDef): Decor[] {
  const rng = createRng(level.id.split('').reduce((h, c) => h * 31 + c.charCodeAt(0), 7));
  const out: Decor[] = [];
  const nearDefender = (c: number, r: number, min: number) => level.defenders.some((d) => Math.hypot(d.col - c, d.row - r) < min);
  const reserved = (c: number, r: number) => level.id === 'bombonera' && c >= level.cols - 7 && r <= 6;
  if (level.id === 'bombonera') out.push({ kind: 'bombonera', col: level.cols - 3, row: 2 });

  for (let c = 0; c < level.cols; c++) {
    for (let r = 0; r < level.rows; r++) {
      const d = distanceToStreet(level, c, r);
      if (d >= 1 && d < 1.5 && !reserved(c, r) && !nearDefender(c, r, 1.5) && rng() < 0.14) out.push({ kind: 'farol', col: c, row: r });
    }
  }

  const M = GROUND_MARGIN;
  for (let c = -M; c < level.cols + M; c += 2) {
    for (let r = -M; r < level.rows + M; r += 2) {
      const tiles = [
        [c, r],
        [c + 1, r],
        [c, r + 1],
        [c + 1, r + 1],
      ];
      if (tiles.some(([tc, tr]) => distanceToStreet(level, tc, tr) < 2 || reserved(tc, tr) || isAlley(level, tc, tr))) continue;
      const cx = c + 0.5;
      const cy = r + 0.5;
      if (nearDefender(cx, cy, 2.5)) continue;
      const roll = rng();
      const pick = HOUSES[Math.floor(rng() * HOUSES.length)];
      const inside = cx >= 0 && cy >= 0 && cx < level.cols && cy < level.rows;
      if (roll > (inside ? 0.6 : 0.7)) continue;
      const flip = distanceToStreet(level, cx + 2, cy) < distanceToStreet(level, cx, cy + 2);
      out.push({ kind: pick, col: cx, row: cy, flip });
    }
  }
  return out;
}
