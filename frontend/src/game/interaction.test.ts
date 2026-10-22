import { describe, expect, it } from 'vitest';
import { clickFan, fanConfig, fanPosition, qteDurationsMs, qteScheduleConfig, rollQteSchedule } from './fanQte';
import { chooseBranch, createSim, step } from './sim';
import { allRoutes, levels, outgoing } from './levels';
import { createBoss, stepBoss } from './boss';
import { greedyTurn } from './autoplay';
import { balance } from './balance';
import { applyUpgrades } from './progression';
import { PROFILES } from './profiles';
import { passiveAttackFactor, type PassiveMode } from './passive';
import interactionConfig from '../data/interaction.json';

describe('Gordo Ventilador', () => {
  it('acepta ocho clicks en el círculo visible y conserva el empuje de cada golpe', () => {
    const q = { elapsedMs: 1000, hits: 0 };
    const bus = { x: 640, y: 360 };
    const size = { width: 1280, height: 720 };
    const before = fanPosition(q, bus, size);
    expect(clickFan(q, { x: 10, y: 10 }, before)).toBe(false);
    for (let i = 0; i < fanConfig.hitsRequired; i++) expect(clickFan(q, fanPosition(q, bus, size), fanPosition(q, bus, size))).toBe(true);
    expect(q.hits).toBe(fanConfig.hitsRequired);
    expect(fanPosition(q, bus, size).x).toBeGreaterThan(before.x);
    q.elapsedMs = fanConfig.durationMs;
    expect(clickFan(q, before, before)).toBe(false);
  });
});

describe('pasivas en campaña y boss', () => {
  it('reparar restaura vida, acelerar aumenta el avance y disparar sigue por defecto', () => {
    const level = { ...levels[0], defenders: [] };
    const repair = createSim(level);
    repair.bus.hp -= 200; repair.bus.passive = 'repair';
    step(repair, 1000);
    expect(repair.bus.hp).toBeGreaterThan(repair.bus.maxHp - 200);
    const normal = createSim(level), fast = createSim(level);
    fast.bus.passive = 'accelerate';
    step(normal, 1000); step(fast, 1000);
    expect(fast.bus.traveled).toBeGreaterThan(normal.bus.traveled);
    expect(normal.bus.passive).toBe('shoot');
    const boss = createBoss(); boss.bus.hp -= 200; boss.bus.passive = 'repair';
    stepBoss(boss, 1000);
    expect(boss.bus.hp).toBeGreaterThan(boss.bus.maxHp - 200);
  });
  it('con reparar o acelerar el bondi sigue disparando, a la mitad de daño', () => {
    expect(passiveAttackFactor('shoot')).toBe(1);
    expect(passiveAttackFactor('repair')).toBe(interactionConfig.passive.otherModesAttackFactor);
    expect(passiveAttackFactor('accelerate')).toBe(interactionConfig.passive.otherModesAttackFactor);
    const damageDealt = (mode: PassiveMode) => {
      const s = createSim({ ...levels[0], defenders: [{ type: 'balconero', col: 1, row: 1 }] });
      s.bus.passive = mode;
      s.defenders[0].pos = { ...s.bus.pos }; s.defenders[0].revealed = true;
      const before = s.defenders[0].hp;
      step(s, 3000);
      return before - s.defenders[0].hp;
    };
    expect(damageDealt('repair')).toBeGreaterThan(0);
    expect(damageDealt('accelerate')).toBeGreaterThan(0);
    expect(damageDealt('repair')).toBeLessThan(damageDealt('shoot'));
    const boss = createBoss(); boss.bus.passive = 'repair';
    stepBoss(boss, 20000);
    expect(boss.events.some((e) => e.kind === 'shot')).toBe(true);
  });
  it('cada pasiva gana algo que se nota y ninguna le regala el nivel 3 a una cuenta nueva', () => {
    const run = (levelIndex: number, profile: keyof typeof PROFILES, mode: PassiveMode) => allRoutes(levels[levelIndex]).map((route) => {
      const p = PROFILES[profile];
      const s = createSim(levels[levelIndex], { seed: 1, balance: applyUpgrades(balance, p), deck: p.deck });
      for (let i = 0; i < route.length - 1; i++) if (outgoing(levels[levelIndex], route[i]).length > 1) chooseBranch(s, route[i], route[i + 1]);
      s.bus.passive = mode;
      while (s.outcome === 'playing' && s.timeMs < 600000) { greedyTurn(s); step(s, 100); s.events = []; }
      return s;
    });
    for (const mode of ['shoot', 'repair', 'accelerate'] as const) {
      expect(run(2, 'nuevo', mode).some((s) => s.outcome === 'victory')).toBe(false);
      expect(run(2, 'maximo', mode).every((s) => s.outcome === 'victory')).toBe(true);
    }
    const [shoot] = run(1, 'medio', 'shoot'), [repair] = run(1, 'medio', 'repair'), [fast] = run(1, 'medio', 'accelerate');
    expect(repair.bus.hp).toBeGreaterThan(shoot.bus.hp);
    expect(fast.timeMs).toBeLessThan(shoot.timeMs * 0.8);
  });
  it('los balconeros permanecen en la fachada al atacar', () => {
    const sim = createSim({ ...levels[0], defenders: [{ type: 'balconero', col: 1, row: 1 }] });
    const home = { ...sim.defenders[0].pos };
    step(sim, 4000);
    expect(sim.defenders[0].pos).toEqual(home);
    expect(sim.defenders[0].moving).toBe(false);
  });
});

describe('Sorteo de los QTE', () => {
  it('cada partida baraja el orden y sortea los momentos, sin que un QTE pise al anterior', () => {
    const orders = new Set<string>();
    const firstTimes = new Set<number>();
    const [gapMin, gapMax] = qteScheduleConfig.gapWindowMs;
    for (let i = 0; i < 200; i++) {
      const schedule = rollQteSchedule();
      orders.add(schedule.map((q) => q.kind).join(','));
      firstTimes.add(schedule[0].atMs);
      expect(schedule.map((q) => q.kind).sort()).toEqual(Object.keys(qteDurationsMs).sort());
      expect(schedule[0].atMs).toBeGreaterThanOrEqual(qteScheduleConfig.firstAtWindowMs[0]);
      expect(schedule[0].atMs).toBeLessThanOrEqual(qteScheduleConfig.firstAtWindowMs[1]);
      for (let k = 1; k < schedule.length; k++) {
        const gap = schedule[k].atMs - schedule[k - 1].atMs - qteDurationsMs[schedule[k - 1].kind];
        expect(gap).toBeGreaterThanOrEqual(gapMin);
        expect(gap).toBeLessThanOrEqual(gapMax);
      }
    }
    expect(orders).toEqual(new Set(['fan,mobile', 'mobile,fan']));
    expect(firstTimes.size).toBeGreaterThan(50);
  });
});
