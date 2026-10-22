import config from '../data/neighborhood.json';
import { balance } from './balance';
import { distanceToSegment, nodePoint, type LevelDef } from './levels';
import { createRng } from './rng';
import { SCENERY, type ScenerySpec } from './scenery';

export type DecorKind = string;
export interface Decor {
  kind: DecorKind;
  /** Integer origin and dimensions are the authoritative occupied cells. */
  originCol: number;
  originRow: number;
  cols: number;
  rows: number;
  /** Grid coordinates of the lot center, used for depth sorting. */
  col: number;
  row: number;
  flip: boolean;
  corner: boolean;
  tall: boolean;
}

export type CellKind = 'road' | 'lane' | 'sidewalk' | 'lot';
export interface NeighborhoodCell { kind: CellKind; lot?: number }
export interface Neighborhood {
  cells: Map<string, NeighborhoodCell>;
  lots: Decor[];
  lamps: Decor[];
  bounds: { minCol: number; minRow: number; maxCol: number; maxRow: number };
}

export const GROUND_MARGIN = config.groundMargin;
export const cellKey = (col: number, row: number) => `${col},${row}`;
const mod = (n: number, base: number) => ((n % base) + base) % base;
const cache = new WeakMap<LevelDef, Neighborhood>();

export function distanceToStreet(level: LevelDef, col: number, row: number): number {
  return Math.min(...level.edges.map(([a, b]) => distanceToSegment({ x: col, y: row }, nodePoint(level, a), nodePoint(level, b))));
}

export function isStreet(level: LevelDef, col: number, row: number): boolean {
  return distanceToStreet(level, col, row) < 0.5;
}

/** Internal passages continue through the whole neighborhood, including the outskirts. */
export function isAlley(_level: LevelDef, col: number, row: number): boolean {
  return mod(col + GROUND_MARGIN, config.blockSize) === config.blockSize - 1 || mod(row + GROUND_MARGIN, config.blockSize) === config.blockSize - 1;
}

export function footprint(d: Decor): Array<[number, number]> {
  return Array.from({ length: d.cols * d.rows }, (_, i) => [d.originCol + i % d.cols, d.originRow + Math.floor(i / d.cols)]);
}

function lot(kind: string, c: number, r: number, cols: number, rows: number, flip: boolean, corner: boolean, tall: boolean): Decor {
  return { kind, originCol: c, originRow: r, cols, rows, col: c + (cols - 1) / 2, row: r + (rows - 1) / 2, flip, corner, tall };
}

/** Each ground cell belongs to exactly one lot, street or pedestrian path. No random holes. */
export function neighborhood(level: LevelDef): Neighborhood {
  const previous = cache.get(level);
  if (previous) return previous;
  const rng = createRng(level.id.split('').reduce((h, c) => h * 31 + c.charCodeAt(0), 7));
  const bounds = { minCol: -GROUND_MARGIN, minRow: -GROUND_MARGIN, maxCol: level.cols + GROUND_MARGIN, maxRow: level.rows + GROUND_MARGIN };
  const cells = new Map<string, NeighborhoodCell>();
  const lots: Decor[] = [];
  const lamps: Decor[] = [];
  const movementReserve = new Set<string>();
  for (let c = bounds.minCol; c < bounds.maxCol; c++) for (let r = bounds.minRow; r < bounds.maxRow; r++) {
    if (isStreet(level, c, r)) cells.set(cellKey(c, r), { kind: 'road' });
    else if (isAlley(level, c, r)) cells.set(cellKey(c, r), { kind: 'lane' });
    else if (distanceToStreet(level, c, r) < 1.6 || level.defenders.some((d) => Math.hypot(d.col - c, d.row - r) < 0.8)) cells.set(cellKey(c, r), { kind: 'sidewalk' });
    if (level.defenders.some((d) => Math.hypot(d.col - c, d.row - r) < balance.defenders[d.type].leashTiles + 0.7)) movementReserve.add(cellKey(c, r));
  }

  const occupy = (d: Decor) => {
    const index = lots.length;
    lots.push(d);
    for (const [c, r] of footprint(d)) cells.set(cellKey(c, r), { kind: 'lot', lot: index });
  };
  // The stadium is the only pre-existing large landmark and owns an explicit 6×5 lot.
  if (level.id === 'bombonera') {
    const stadium = lot('bombonera', level.cols - config.stadiumCols, 0, config.stadiumCols, config.stadiumRows, false, false, true);
    if (footprint(stadium).every(([c, r]) => !isStreet(level, c, r) && !movementReserve.has(cellKey(c, r)))) occupy(stadium);
  }

  const path = (c: number, r: number) => {
    const kind = cells.get(cellKey(c, r))?.kind;
    return kind === 'road' || kind === 'lane' || kind === 'sidewalk';
  };
  const access = (c: number, r: number, w: number, h: number) => {
    const north = Array.from({ length: w }, (_, i) => path(c + i, r - 1)).some(Boolean);
    const south = Array.from({ length: w }, (_, i) => path(c + i, r + h)).some(Boolean);
    const west = Array.from({ length: h }, (_, i) => path(c - 1, r + i)).some(Boolean);
    const east = Array.from({ length: h }, (_, i) => path(c + w, r + i)).some(Boolean);
    return { corner: (north && east) || (east && south) || (south && west) || (west && north), east, south };
  };
  const usage = Object.fromEntries(SCENERY.map((s) => [s.id, 0]));
  for (let r = bounds.minRow; r < bounds.maxRow; r++) for (let c = bounds.minCol; c < bounds.maxCol; c++) {
    if (cells.has(cellKey(c, r))) continue;
    const candidates = SCENERY.map((spec) => ({ spec, score: usage[spec.id] * 0.45 - spec.cols * spec.rows * 0.55 + rng() })).sort((a, b) => a.score - b.score);
    let placed = false;
    for (const { spec } of candidates) {
      for (const rotate of spec.cols === spec.rows ? [false] : [false, true]) {
        const w = rotate ? spec.rows : spec.cols, h = rotate ? spec.cols : spec.rows;
        if (c + w > bounds.maxCol || r + h > bounds.maxRow) continue;
        const tiles = footprint(lot(spec.id, c, r, w, h, rotate, false, spec.tall));
        if (tiles.some(([x, y]) => cells.has(cellKey(x, y)) || (spec.tall && movementReserve.has(cellKey(x, y))))) continue;
        const a = access(c, r, w, h);
        if (spec.corner === 'required' && !a.corner || spec.corner === 'forbidden' && a.corner) continue;
        occupy(lot(spec.id, c, r, w, h, spec.cols === spec.rows ? a.east && !a.south : rotate, a.corner, spec.tall));
        usage[spec.id]++;
        placed = true;
        break;
      }
      if (placed) break;
    }
    // A thin access walkway is a valid use of a cell when no legal footprint fits.
    if (!placed) cells.set(cellKey(c, r), { kind: 'sidewalk' });
  }

  for (const [key, cell] of cells) {
    if (cell.kind !== 'sidewalk' && cell.kind !== 'lane') continue;
    const [c, r] = key.split(',').map(Number);
    if (mod(c * 7 + r * 11, config.lampSpacing) !== 0) continue;
    if (level.defenders.some((d) => Math.hypot(d.col - c, d.row - r) < 1)) continue;
    if (![[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].some(([x, y]) => cells.get(cellKey(x, y))?.kind === 'lot')) continue;
    lamps.push(lot('farol', c, r, 1, 1, false, false, false));
  }
  const result = { cells, lots, lamps, bounds };
  cache.set(level, result);
  return result;
}

export function decorations(level: LevelDef): Decor[] {
  const city = neighborhood(level);
  return [...city.lots, ...city.lamps];
}

export function sceneryOf(d: Decor): ScenerySpec | undefined {
  return SCENERY.find((s) => s.id === d.kind);
}
