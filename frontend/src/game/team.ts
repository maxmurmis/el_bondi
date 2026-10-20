import raw from '../data/equipo.json';

/** The player's team: its name and the two colors the bondi is painted with. Stored apart from progress. */

export interface TeamConfig {
  nombrePorDefecto: string;
  largoMaximo: number;
  coloresPorDefecto: [string, string];
  paleta: Array<{ nombre: string; hex: string }>;
}

export interface Team {
  version: 1;
  nombre: string;
  /** [main, accent] as #rrggbb: the main paint takes the bus red, the accent takes the white. */
  colores: [string, string];
}

export const teamConfig = raw as TeamConfig;
export const TEAM_KEY = 'el_bondi_equipo';

export function defaultTeam(cfg: TeamConfig = teamConfig): Team {
  return { version: 1, nombre: cfg.nombrePorDefecto, colores: [...cfg.coloresPorDefecto] };
}

/** Trim and cut the name; an empty name falls back to the default. */
export function cleanName(name: unknown, cfg: TeamConfig = teamConfig): string {
  const text = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, cfg.largoMaximo).trim() : '';
  return text || cfg.nombrePorDefecto;
}

const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

/** Turn anything read from storage into a valid team. */
export function sanitizeTeam(raw: unknown, cfg: TeamConfig = teamConfig): Team {
  const fresh = defaultTeam(cfg);
  if (!raw || typeof raw !== 'object') return fresh;
  const t = raw as Partial<Team>;
  const colores = Array.isArray(t.colores) && t.colores.length === 2 && t.colores.every(isHex) ? t.colores : fresh.colores;
  return { version: 1, nombre: cleanName(t.nombre, cfg), colores: [colores[0].toLowerCase(), colores[1].toLowerCase()] };
}

export function loadTeam(storage: Pick<Storage, 'getItem'> | undefined): Team {
  try {
    const text = storage?.getItem(TEAM_KEY);
    return text ? sanitizeTeam(JSON.parse(text)) : defaultTeam();
  } catch {
    return defaultTeam();
  }
}

export function saveTeam(storage: Pick<Storage, 'setItem'> | undefined, t: Team) {
  try {
    storage?.setItem(TEAM_KEY, JSON.stringify(t));
  } catch {
    // Storage blocked: the team lasts for this session only.
  }
}
