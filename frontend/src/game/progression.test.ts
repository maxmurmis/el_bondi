import { describe, expect, it } from 'vitest';
import { balance } from './balance';
import { levels } from './levels';
import {
  applyRunResult,
  applyUpgrades,
  unlockAction,
  buyActionLevel,
  buyBusUpgrade,
  defaultProgress,
  isLevelUnlocked,
  loadProgress,
  nextBusCost,
  progression,
  runPayout,
  saveProgress,
  setDeck,
  validateProgression,
  type Progress,
} from './progression';

const rich = (p: Progress = defaultProgress()): Progress => ({ ...p, pesos: 100_000 });

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), data };
}

describe('progression.json', () => {
  it('es válido', () => {
    expect(validateProgression()).toEqual([]);
  });
});

describe('cuenta nueva', () => {
  it('arranca sin plata, con cuatro ataques equipados y solo el nivel 1 abierto', () => {
    const p = defaultProgress();
    expect(p.pesos).toBe(0);
    expect(p.unlockedActions).toEqual(balance.defaultDeck);
    expect(p.deck).toEqual(balance.defaultDeck);
    expect(isLevelUnlocked(p, 0)).toBe(true);
    expect(isLevelUnlocked(p, 1)).toBe(false);
  });

  it('sin mejoras, las cartas ofensivas igualan el ataque base', () => {
    const upgraded = applyUpgrades(balance, defaultProgress());
    expect(upgraded.actions.bajar_hinchas.power).toBe(upgraded.bus.basicAttack.damage);
    expect(upgraded.actions.refuerzos.power).toBe(upgraded.bus.basicAttack.damage);
  });
});

describe('guardado', () => {
  it('ida y vuelta', () => {
    const st = memoryStorage();
    const p = { ...rich(), clearedLevels: [levels[0].id] };
    saveProgress(st, p);
    expect(loadProgress(st)).toEqual(p);
  });

  it('migra la plata guardada con el nombre viejo', () => {
    const st = memoryStorage({ el_bondi_progress: JSON.stringify({ version: 1, dollars: 321 }) });
    expect(loadProgress(st).pesos).toBe(321);
  });

  it('datos corruptos dan una cuenta nueva', () => {
    expect(loadProgress(memoryStorage({ el_bondi_progress: '{no es json' }))).toEqual(defaultProgress());
  });

  it('valores fuera de rango se acotan', () => {
    const st = memoryStorage({
      el_bondi_progress: JSON.stringify({ version: 1, pesos: -5, busLevels: { vida: 99 }, actionLevels: { bajar_hinchas: 42 }, deck: ['x'] }),
    });
    const p = loadProgress(st);
    expect(p.pesos).toBe(0);
    expect(p.busLevels.vida).toBe(99);
    expect(p.actionLevels.bajar_hinchas).toBe(progression.actionUpgrades.maxLevel);
    expect(p.deck).toEqual(balance.defaultDeck);
  });

  it('un storage que tira error no rompe', () => {
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    };
    expect(loadProgress(broken)).toEqual(defaultProgress());
    expect(() => saveProgress(broken, defaultProgress())).not.toThrow();
  });
});

describe('compras', () => {
  it('sin plata no compra', () => {
    expect(buyBusUpgrade(defaultProgress(), 'vida').result).toBe('no_money');
  });

  it('una mejora del bondi cobra el precio del nivel y sube uno', () => {
    const { progress, result } = buyBusUpgrade(rich(), 'vida');
    expect(result).toBe('ok');
    expect(progress.busLevels.vida).toBe(1);
    expect(progress.pesos).toBe(100_000 - progression.busUpgrades.vida.baseCost);
  });

  it('sube siempre y el precio es exponencial', () => {
    let p = rich();
    for (let i = 0; i < 10; i++) p = buyBusUpgrade(p, 'blindaje').progress;
    expect(p.busLevels.blindaje).toBe(10);
    expect(nextBusCost(p, 'blindaje')).toBeGreaterThan(nextBusCost({ ...p, busLevels: { ...p.busLevels, blindaje: 9 } }, 'blindaje'));
  });

  it('compra una carta adicional una sola vez y la permite elegir sin cargarla', () => {
    const p = rich();
    const { progress, result } = unlockAction(p, 'cortar_luz');
    expect(result).toBe('ok');
    expect(progress.pesos).toBe(p.pesos - progression.unlockCosts.cortar_luz);
    expect(progress.unlockedActions).toContain('cortar_luz');
    expect(unlockAction(progress, 'cortar_luz')).toEqual({ progress, result: 'already_unlocked' });
    const deck = ['bajar_hinchas', 'refuerzos', 'cortar_luz', 'coimear_comisario'];
    expect(setDeck(progress, deck).deck).toEqual(deck);
  });

  it('las básicas se eligen sin ahorros, las adicionales requieren una compra y no se mejoran bloqueadas', () => {
    const p = defaultProgress();
    expect(setDeck(p, [...balance.defaultDeck].reverse()).deck).toEqual([...balance.defaultDeck].reverse());
    expect(unlockAction(p, 'cortar_luz').result).toBe('no_money');
    expect(buyActionLevel(rich(), 'cortar_luz').result).toBe('locked');
  });

  it('las compras no mutan la cuenta original', () => {
    const p = rich();
    buyBusUpgrade(p, 'ataque');
    expect(p.busLevels.ataque).toBe(0);
  });
});

describe('mazo', () => {
  it('rechaza acciones bloqueadas o repetidas', () => {
    const p = defaultProgress();
    expect(setDeck(p, ['bajar_hinchas', 'refuerzos', 'jueguitos', 'presidente_fifa'])).toBe(p);
    expect(setDeck(p, ['bajar_hinchas', 'bajar_hinchas', 'jueguitos', 'refuerzos'])).toBe(p);
  });
  it('repara el guardado anterior con todas las cartas vacías sin perder los ahorros', () => {
    const p = { ...defaultProgress(), version: 1, pesos: 37, loadedActions: [], deck: [], clearedLevels: [levels[0].id] };
    const loaded = loadProgress(memoryStorage({ el_bondi_progress: JSON.stringify(p) }));
    expect(loaded.deck).toEqual(balance.defaultDeck);
    expect(loaded.pesos).toBe(37);
    expect(loaded.clearedLevels).toEqual([levels[0].id]);
  });
  it('conserva cartas compradas, niveles y mazo elegido al ganar, perder y volver a cargar el juego', () => {
    let p = unlockAction(rich(), 'cortar_luz').progress;
    p = buyActionLevel(p, 'cortar_luz').progress;
    p = setDeck(p, ['bajar_hinchas', 'refuerzos', 'cortar_luz', 'coimear_comisario']);
    for (const outcome of ['victory', 'defeat'] as const) {
      const ended = applyRunResult(p, 0, outcome, 0).progress;
      const loaded = loadProgress(memoryStorage({ el_bondi_progress: JSON.stringify(ended) }));
      expect(loaded.deck).toEqual(p.deck);
      expect(loaded.unlockedActions).toEqual(p.unlockedActions);
      expect(loaded.actionLevels.cortar_luz).toBe(2);
    }
  });
  it('migra cartas antiguas sin perder desbloqueos ni niveles ya obtenidos', () => {
    const old = { version: 1, pesos: 81, unlockedActions: [...balance.defaultDeck, 'presidente_fifa'], loadedActions: ['cortar_luz'], actionLevels: { presidente_fifa: 3 }, deck: ['bajar_hinchas', 'refuerzos', 'cortar_luz', 'presidente_fifa'] };
    const p = loadProgress(memoryStorage({ el_bondi_progress: JSON.stringify(old) }));
    expect(p.version).toBe(2);
    expect(p.deck).toEqual(old.deck);
    expect(p.unlockedActions).toContain('cortar_luz');
    expect(p.actionLevels.presidente_fifa).toBe(3);
    expect(p.pesos).toBe(81);
    expect(p).not.toHaveProperty('loadedActions');
  });
});

describe('efecto de las mejoras', () => {
  it('mejora las especiales de forma permanente y conserva el daño de las dos hinchadas igual a Ataque', () => {
    const p = buyActionLevel(rich(), 'refuerzos').progress;
    const b = applyUpgrades(balance, p);
    expect(b.actions.refuerzos.cost).toBeLessThan(balance.actions.refuerzos.cost);
    expect(b.actions.refuerzos.cooldownMs).toBeLessThan(balance.actions.refuerzos.cooldownMs);
    expect(b.actions.refuerzos.power).toBe(b.bus.basicAttack.damage);
    const j = applyUpgrades(balance, buyActionLevel(rich(), 'jueguitos').progress);
    expect(j.actions.jueguitos.power).toBeGreaterThan(balance.actions.jueguitos.power);
    expect(applyRunResult(p, 0, 'defeat', 0).progress.actionLevels.refuerzos).toBe(2);
  });
  it('cada mejora toca su stat', () => {
    let p = rich();
    p = buyBusUpgrade(p, 'vida').progress;
    p = buyBusUpgrade(p, 'blindaje').progress;
    p = buyBusUpgrade(p, 'ataque').progress;
    const b = applyUpgrades(balance, p);
    const bu = progression.busUpgrades;
    expect(b.bus.maxHp).toBe(Math.round(balance.bus.maxHp * (1 + bu.vida.perLevel)));
    expect(b.bus.armor).toBeCloseTo(bu.blindaje.perLevel, 6);
    expect(b.bus.basicAttack.damage).toBeCloseTo(balance.bus.basicAttack.damage * (1 + bu.ataque.perLevel), 6);
    expect(b.actions.bajar_hinchas.power).toBeCloseTo(b.bus.basicAttack.damage, 6);
    expect(b.actions.refuerzos.power).toBeCloseTo(b.bus.basicAttack.damage, 6);
    expect(b.actions.bajar_hinchas.cost).toBe(balance.actions.bajar_hinchas.cost);
    expect(balance.bus.armor).toBe(0);
  });
});

describe('pago de la partida', () => {
  it('ganar paga lo ganado más el bonus del primer triunfo, una sola vez', () => {
    const first = applyRunResult(defaultProgress(), 0, 'victory', 120);
    expect(first.payout).toEqual({ pesos: 120 + progression.payout.firstClearBonus[0], firstClear: true });
    expect(isLevelUnlocked(first.progress, 1)).toBe(true);
    expect(runPayout(first.progress, 0, 'victory', 120)).toEqual({ pesos: 120, firstClear: false });
  });

  it('perder paga la mitad y no abre el nivel siguiente', () => {
    const { progress, payout } = applyRunResult(defaultProgress(), 0, 'defeat', 101);
    expect(payout.pesos).toBe(Math.floor(101 * progression.payout.defeatMultiplier));
    expect(isLevelUnlocked(progress, 1)).toBe(false);
  });
});
