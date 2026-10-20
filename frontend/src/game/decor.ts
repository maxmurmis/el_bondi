import { distanceToSegment, nodePoint, type LevelDef } from './levels';
import { createRng } from './rng';

/** Scenery placed around the street. Pure and seeded, so a level always looks the same. */

export type DecorKind = 'casa_1' | 'casa_2' | 'casa_3' | 'farol' | 'bombonera';

export interface Decor {
  kind: DecorKind;
  col: number;
  row: number;
}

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

export function decorations(level: LevelDef): Decor[] {
  const rng = createRng(level.id.split('').reduce((h, c) => h * 31 + c.charCodeAt(0), 7));
  const out: Decor[] = [];
  const nearDefender = (c: number, r: number) => level.defenders.some((d) => Math.hypot(d.col - c, d.row - r) < 2);
  const taken = new Set<string>();
  if (level.id === 'bombonera') {
    out.push({ kind: 'bombonera', col: level.cols - 3, row: 2 });
    for (let c = level.cols - 6; c < level.cols; c++) for (let r = 0; r < 6; r++) taken.add(`${c},${r}`);
  }
  for (let c = 0; c < level.cols; c++) {
    for (let r = 0; r < level.rows; r++) {
      if (taken.has(`${c},${r}`) || nearDefender(c, r)) continue;
      const d = distanceToStreet(level, c, r);
      const roll = rng();
      if (d >= 1 && d < 1.5 && roll < 0.12) out.push({ kind: 'farol', col: c, row: r });
      else if (d >= 2.5 && roll < 0.18) {
        const kinds: DecorKind[] = ['casa_1', 'casa_2', 'casa_3'];
        out.push({ kind: kinds[Math.floor(rng() * kinds.length)], col: c, row: r });
      }
    }
  }
  return out;
}
