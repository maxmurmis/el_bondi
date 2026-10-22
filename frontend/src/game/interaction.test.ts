import { describe, expect, it } from 'vitest';
import { clickFan, fanConfig, fanPosition, qteDurationsMs, qteScheduleConfig, rollQteSchedule } from './fanQte';
import { createSim, step } from './sim';
import { levels } from './levels';
import { createBoss, stepBoss } from './boss';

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
  it('reparar restaura vida sin disparar, acelerar aumenta el avance y disparar sigue por defecto', () => {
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
    expect(boss.events.some((e) => e.kind === 'shot')).toBe(false);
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
