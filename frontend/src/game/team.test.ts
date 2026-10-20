import { describe, expect, it } from 'vitest';
import { cleanName, defaultTeam, loadTeam, sanitizeTeam, saveTeam, TEAM_KEY, teamConfig } from './team';

describe('equipo del jugador', () => {
  it('la paleta tiene colores válidos y sin repetir, e incluye los colores por defecto', () => {
    const hexes = teamConfig.paleta.map((c) => c.hex);
    for (const h of hexes) expect(h).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(hexes).size).toBe(hexes.length);
    for (const c of teamConfig.coloresPorDefecto) expect(hexes).toContain(c);
  });

  it('el nombre se limpia, se corta al largo máximo y nunca queda vacío', () => {
    expect(cleanName('  Los   Pibes  ')).toBe('Los Pibes');
    expect(cleanName('x'.repeat(40))).toHaveLength(teamConfig.largoMaximo);
    expect(cleanName('   ')).toBe(teamConfig.nombrePorDefecto);
    expect(cleanName(42)).toBe(teamConfig.nombrePorDefecto);
  });

  it('un equipo corrupto vuelve a los valores por defecto sin romper', () => {
    expect(sanitizeTeam(null)).toEqual(defaultTeam());
    expect(sanitizeTeam({ nombre: 'Morados', colores: ['violeta', '#fff'] })).toEqual({ ...defaultTeam(), nombre: 'Morados' });
    expect(sanitizeTeam({ nombre: 'Morados', colores: ['#7B2FBE', '#FFFFFF'] }).colores).toEqual(['#7b2fbe', '#ffffff']);
  });

  it('se guarda y se lee de la misma clave, y tolera un storage bloqueado o con basura', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const t = { version: 1 as const, nombre: 'Morados', colores: ['#7b2fbe', '#f2c200'] as [string, string] };
    saveTeam(storage, t);
    expect(mem.has(TEAM_KEY)).toBe(true);
    expect(loadTeam(storage)).toEqual(t);
    mem.set(TEAM_KEY, '{no es json');
    expect(loadTeam(storage)).toEqual(defaultTeam());
    expect(loadTeam(undefined)).toEqual(defaultTeam());
    expect(() => saveTeam({ setItem: () => { throw new Error('bloqueado'); } }, t)).not.toThrow();
  });
});
