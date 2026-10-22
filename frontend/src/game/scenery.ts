import raw from '../data/scenery.json';

export interface ScenerySpec {
  id: string;
  name: string;
  cols: number;
  rows: number;
  corner: 'required' | 'forbidden' | 'any';
  tall: boolean;
  passable: boolean;
}

export const SCENERY = raw as ScenerySpec[];
export const SCENERY_BY_ID = Object.fromEntries(SCENERY.map((s) => [s.id, s]));

export function validateScenery(specs: ScenerySpec[] = SCENERY): string[] {
  const problems: string[] = [];
  if (new Set(specs.map((s) => s.id)).size !== specs.length) problems.push('id de escenario repetido');
  for (const s of specs) {
    if (![s.cols, s.rows].every((n) => Number.isInteger(n) && n > 0 && n <= 2)) problems.push(`lote inválido: ${s.id}`);
    if (!['required', 'forbidden', 'any'].includes(s.corner)) problems.push(`esquina inválida: ${s.id}`);
  }
  return problems;
}
