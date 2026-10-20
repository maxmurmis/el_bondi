import { describe, expect, it } from 'vitest';
import { barrios, hexColor } from './barrios';

describe('barrios', () => {
  it('La Boca va primero y es el único abierto por ahora', () => {
    expect(barrios[0].id).toBe('la_boca');
    expect(barrios.filter((b) => b.abierto).map((b) => b.id)).toEqual(['la_boca']);
  });

  it('cada barrio tiene ids únicos, colores válidos y un bondi de otro club', () => {
    expect(new Set(barrios.map((b) => b.id)).size).toBe(barrios.length);
    for (const b of barrios) {
      for (const c of [...b.colorLocal, ...b.colorBondi]) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      expect(b.visitante).not.toBe(b.local);
    }
  });

  it('hexColor convierte #rrggbb a número', () => {
    expect(hexColor('#e53935')).toBe(0xe53935);
  });
});
