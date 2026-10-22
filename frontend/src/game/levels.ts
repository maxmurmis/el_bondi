import raw from '../data/levels.json';
import { DEFENDER_IDS, type DefenderId } from './balance';

export interface Point {
  x: number;
  y: number;
}

export interface LevelDef {
  id: string;
  mode?: 'boss';
  name: string;
  description: string;
  cols: number;
  rows: number;
  difficulty: { hpMultiplier: number; damageMultiplier: number };
  nodes: Record<string, [number, number]>;
  edges: Array<[string, string]>;
  start: string;
  exit: string;
  defenders: Array<{ type: DefenderId; col: number; row: number; variant?: number }>;
  /** Position of the level on the neighborhood map, in screen pixels (1280×720). */
  map: { x: number; y: number };
}

export const levels = raw as unknown as LevelDef[];

export function nodePoint(level: LevelDef, id: string): Point {
  const [x, y] = level.nodes[id];
  return { x, y };
}

export function outgoing(level: LevelDef, id: string): string[] {
  return level.edges.filter(([from]) => from === id).map(([, to]) => to);
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Return the distance from point p to the segment ab. */
export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Return every route from start to exit as a list of node ids. */
export function allRoutes(level: LevelDef): string[][] {
  if (level.mode === 'boss') return [];
  const routes: string[][] = [];
  const walk = (node: string, route: string[]) => {
    if (route.includes(node)) throw new Error(`ciclo en ${level.id} por ${node}`);
    const next = [...route, node];
    if (node === level.exit) {
      routes.push(next);
      return;
    }
    for (const to of outgoing(level, node)) walk(to, next);
  };
  walk(level.start, []);
  return routes;
}

export function routeLength(level: LevelDef, route: string[]): number {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += distance(nodePoint(level, route[i - 1]), nodePoint(level, route[i]));
  }
  return total;
}

/** Return the list of problems in a level definition; empty means valid. */
export function validateLevel(level: LevelDef): string[] {
  if (level.mode === 'boss') return level.defenders.length === 0 && level.edges.length === 0 ? [] : ['la arena no usa rutas ni defensores de recorrido'];
  const problems: string[] = [];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < level.cols && y < level.rows;
  for (const [id, [x, y]] of Object.entries(level.nodes)) {
    if (!inside(x, y)) problems.push(`nodo ${id} fuera de la grilla`);
  }
  for (const [from, to] of level.edges) {
    if (!level.nodes[from] || !level.nodes[to]) {
      problems.push(`tramo ${from}-${to} con nodo inexistente`);
      continue;
    }
    const a = nodePoint(level, from);
    const b = nodePoint(level, to);
    if (a.x !== b.x && a.y !== b.y) problems.push(`tramo ${from}-${to} no es recto en la grilla`);
  }
  if (!level.nodes[level.start] || !level.nodes[level.exit]) {
    problems.push('start o exit inexistente');
    return problems;
  }
  if (outgoing(level, level.start).length !== 1) problems.push('start debe tener un solo tramo de salida');
  if (outgoing(level, level.exit).length !== 0) problems.push('exit no puede tener tramos de salida');
  for (const id of Object.keys(level.nodes)) {
    if (id !== level.exit && outgoing(level, id).length === 0) problems.push(`nodo ${id} sin salida`);
  }
  try {
    if (allRoutes(level).length === 0) problems.push('no hay ruta de start a exit');
  } catch (e) {
    problems.push((e as Error).message);
  }
  for (const d of level.defenders) {
    if (d.variant !== undefined && (!Number.isInteger(d.variant) || d.variant < 0 || d.variant > 2)) problems.push(`variante inválida en ${d.col},${d.row}`);
    if (!DEFENDER_IDS.includes(d.type)) problems.push(`defensor de tipo desconocido ${d.type}`);
    if (!inside(d.col, d.row)) problems.push(`defensor ${d.type} fuera de la grilla en ${d.col},${d.row}`);
    const p = { x: d.col, y: d.row };
    for (const [from, to] of level.edges) {
      if (!level.nodes[from] || !level.nodes[to]) continue;
      if (distanceToSegment(p, nodePoint(level, from), nodePoint(level, to)) < 1) {
        problems.push(`defensor ${d.type} en ${d.col},${d.row} está sobre el camino`);
        break;
      }
    }
  }
  return problems;
}
