import { describe, expect, it } from 'vitest';
import { balance } from './balance';
import { levels } from './levels';
import {
  applyRunResult,
  applyUpgrades,
  buyActionLevel,
  buyBusUpgrade,
  defaultProgress,
  isLevelUnlocked,
  loadProgress,
  progression,
  runPayout,
  saveProgress,
  setDeck,
  unlockAction,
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
  it('arranca sin plata, con el mazo inicial y solo el nivel 1 abierto', () => {
    const p = defaultProgress();
    expect(p.pesos).toBe(0);
    expect(p.deck).toHaveLength(balance.deckSize);
    expect(isLevelUnlocked(p, 0)).toBe(true);
    expect(isLevelUnlocked(p, 1)).toBe(false);
  });

  it('sin mejoras, applyUpgrades no cambia el balance', () => {
    expect(applyUpgrades(balance, defaultProgress())).toEqual(balance);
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
    expect(p.busLevels.vida).toBe(progression.busUpgrades.vida.costs.length);
    expect(p.actionLevels.bajar_hinchas).toBe(progression.actionUpgrades.maxLevel);
    expect(p.deck).toEqual(defaultProgress().deck);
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
    expect(progress.pesos).toBe(100_000 - progression.busUpgrades.vida.costs[0]);
  });

  it('no pasa del nivel máximo', () => {
    let p = rich();
    for (let i = 0; i < progression.busUpgrades.blindaje.costs.length; i++) p = buyBusUpgrade(p, 'blindaje').progress;
    expect(buyBusUpgrade(p, 'blindaje').result).toBe('max_level');
  });

  it('no sube una acción bloqueada', () => {
    expect(buyActionLevel(rich(), 'presidente_fifa').result).toBe('locked');
  });

  it('desbloquear una acción la deja en nivel 1 y no se cobra dos veces', () => {
    const { progress } = unlockAction(rich(), 'presidente_fifa');
    expect(progress.unlockedActions).toContain('presidente_fifa');
    expect(progress.actionLevels.presidente_fifa).toBe(1);
    expect(unlockAction(progress, 'presidente_fifa').result).toBe('already_unlocked');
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
});

describe('efecto de las mejoras', () => {
  it('cada mejora toca su stat', () => {
    let p = rich();
    p = buyBusUpgrade(p, 'vida').progress;
    p = buyBusUpgrade(p, 'blindaje').progress;
    p = buyBusUpgrade(p, 'ataque').progress;
    p = buyActionLevel(p, 'bajar_hinchas').progress;
    const b = applyUpgrades(balance, p);
    const bu = progression.busUpgrades;
    const au = progression.actionUpgrades;
    expect(b.bus.maxHp).toBe(Math.round(balance.bus.maxHp * (1 + bu.vida.perLevel)));
    expect(b.bus.armor).toBeCloseTo(bu.blindaje.perLevel, 6);
    expect(b.bus.basicAttack.damage).toBeCloseTo(balance.bus.basicAttack.damage * (1 + bu.ataque.perLevel), 6);
    expect(b.actions.bajar_hinchas.power).toBeCloseTo(balance.actions.bajar_hinchas.power * (1 + au.powerPerLevel), 6);
    expect(b.actions.bajar_hinchas.cost).toBeLessThan(balance.actions.bajar_hinchas.cost);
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
