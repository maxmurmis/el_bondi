import { describe, expect, it } from 'vitest';
import { frases, pickFrase } from './frases';

describe('frases', () => {
  it('hay frases y todas tienen texto y autor', () => {
    expect(frases.length).toBeGreaterThan(0);
    for (const f of frases) {
      expect(f.texto.trim()).not.toBe('');
      expect(f.autor.trim()).not.toBe('');
    }
  });

  it('pickFrase cubre los extremos sin salirse', () => {
    expect(pickFrase(0)).toBe(frases[0]);
    expect(pickFrase(0.999999)).toBe(frases[frases.length - 1]);
  });
});
