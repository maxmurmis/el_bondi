import raw from '../data/barrios.json';

/** Neighborhoods the bus can cross. Edit frontend/src/data/barrios.json to add or open one. */
export interface Barrio {
  id: string;
  nombre: string;
  cancha: string;
  /** Club that defends the neighborhood. The bus is the player's team (see team.ts). */
  local: string;
  /** [main, accent] colors as #rrggbb. */
  colorLocal: [string, string];
  abierto: boolean;
}

export const barrios = raw as Barrio[];

/** Convert "#rrggbb" to the number Phaser expects. */
export function hexColor(hex: string): number {
  return parseInt(hex.slice(1), 16);
}
