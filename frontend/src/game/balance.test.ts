import { describe, expect, it } from 'vitest';
import { actionEffect, balance, validateBalance, type Balance } from './balance';

describe('balance.json', () => {
  it('es válido', () => {
    expect(validateBalance(balance)).toEqual([]);
  });

  it('detecta una acción sin coeficientes', () => {
    const broken: Balance = structuredClone(balance);
    delete broken.coefficients.jueguitos;
    expect(validateBalance(broken)).toContain('acción jueguitos sin coeficientes');
  });
});

describe('actionEffect', () => {
  it('multiplica poder por coeficiente', () => {
    const b: Balance = structuredClone(balance);
    b.actions.bajar_hinchas.power = 100;
    b.coefficients.bajar_hinchas.barra = 1.5;
    expect(actionEffect(b, 'bajar_hinchas', 'barra')).toBe(150);
  });

  it('falla con una acción desconocida', () => {
    expect(() => actionEffect(balance, 'nada', 'barra')).toThrow('acción desconocida');
  });
});
