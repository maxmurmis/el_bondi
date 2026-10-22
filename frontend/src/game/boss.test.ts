import { describe, expect, it } from 'vitest';
import { arenaPoint, bossActionTargets, bossBot, bossConfig, createBoss, MINION_KINDS, ringDistance, stepBoss, useBossAction, wrap, type BossPhase, type BossState } from './boss';
import { balance } from './balance';
import { runHeadless } from './autoplay';
import { levels } from './levels';
import { applyRunResult, defaultProgress, isLevelUnlocked, loadProgress, progression, runPayout } from './progression';

function advanceTo(s: BossState, phase: BossPhase, maxMs = 40000) {
  let ticks = 0;
  while (s.boss.phase !== phase && s.outcome === 'playing' && ticks++ < maxMs / 50) { stepBoss(s, 50); s.events = []; }
  expect(s.boss.phase).toBe(phase);
}
function enemy(kind: typeof MINION_KINDS[number], id = 0, progress = 0.5) {
  return { id, kind, progress, hp: bossConfig.minions[kind].hp, stunnedMs: 0, cooldownMs: 0, attached: false };
}

describe('arena y progreso', () => {
  it('nivel 4 es un boss, se desbloquea al ganar el 3 y conserva cuentas viejas', () => {
    expect(levels[3].mode).toBe('boss');
    const p = defaultProgress();
    expect(isLevelUnlocked(p, 3)).toBe(false);
    const old = { ...p, clearedLevels: levels.slice(0, 3).map((l) => l.id) };
    const restored = loadProgress({ getItem: () => JSON.stringify(old) });
    expect(restored.clearedLevels).toHaveLength(3);
    expect(isLevelUnlocked(restored, 3)).toBe(true);
  });
  it('paga el bonus del nivel 4 una sola vez', () => {
    const first = applyRunResult(defaultProgress(), 3, 'victory', 350);
    expect(first.payout.pesos).toBe(350 + progression.payout.firstClearBonus[3]);
    expect(first.progress.clearedLevels).toContain(levels[3].id);
    expect(runPayout(first.progress, 3, 'victory', 350).pesos).toBe(350);
  });
  it('cruza la unión del circuito en ambos sentidos sin destino', () => {
    const s = createBoss();
    s.boss.phase = 'hidden'; s.boss.leftMs = 1e9; s.nextSpawnMs = 1e9;
    s.bus.progress = 0.999; stepBoss(s, 100);
    expect(s.bus.progress).toBeLessThan(0.01);
    s.bus.direction = -1; stepBoss(s, 100);
    expect(s.bus.progress).toBeCloseTo(0.999);
    stepBoss(s, 40000);
    expect(s.outcome).toBe('playing');
    expect(s.boss.hp).toBe(bossConfig.hp);
  });
  it('frenar no mueve al bondi ni lo vuelve invulnerable', () => {
    const s = createBoss(); s.bus.direction = 0;
    const start = s.bus.progress; stepBoss(s, 5000);
    expect(s.bus.progress).toBe(start); expect(s.bus.hp).toBeLessThan(s.bus.maxHp);
  });
  it('interpela el circuito sin saltos en la unión', () => {
    expect(ringDistance(0.99, 0.01)).toBeCloseTo(0.02);
    expect(arenaPoint(0)).toEqual(arenaPoint(1));
    expect(wrap(-0.1)).toBeCloseTo(0.9);
  });
});

describe('dos ataques y estados', () => {
  it('fija el objetivo al preparar y permite esquivar avanzando o retrocediendo', () => {
    for (const direction of [-1, 1] as const) {
      const s = createBoss(); s.bus.direction = 0;
      advanceTo(s, 'windup'); const target = s.hazard!.progress;
      s.bus.direction = direction; stepBoss(s, bossConfig.phaseMs.stone);
      expect(s.hazard?.progress).toBe(target);
      expect(s.bus.hp).toBe(s.bus.maxHp);
    }
  });
  it('al quedarse en la marca recibe un solo piedrazo, con blindaje aplicado', () => {
    const b = structuredClone(balance); b.bus.armor = 0.3;
    const s = createBoss({ balance: b }); s.bus.direction = 0;
    advanceTo(s, 'windup'); stepBoss(s, bossConfig.phaseMs.stone + 300);
    expect(s.bus.hp).toBeCloseTo(s.bus.maxHp - bossConfig.stone.damage * 0.7);
  });
  it('alterna piedra y bombo y ambos tienen salida en los dos sentidos', () => {
    const s = createBoss(); advanceTo(s, 'windup'); expect(s.hazard?.kind).toBe('stone');
    stepBoss(s, bossConfig.phaseMs.stone + bossConfig.phaseMs.impact); advanceTo(s, 'windup');
    expect(s.hazard?.kind).toBe('drum');
    for (const direction of [-1, 1] as const) {
      const copy = { ...s, bus: { ...s.bus, direction }, boss: { ...s.boss }, minions: [], pending: [], events: [], nextSpawnMs: 1e9 };
      copy.bus.progress = copy.hazard!.progress;
      const hp = copy.bus.hp; stepBoss(copy, bossConfig.phaseMs.drum);
      expect(copy.bus.hp).toBe(hp);
    }
  });
  it('sin moverse recibe el bombazo de bombo', () => {
    const s = createBoss(); s.boss.attack = 'drum'; s.boss.phase = 'windup'; s.boss.leftMs = 50;
    s.hazard = { kind: 'drum', progress: s.bus.progress, radius: bossConfig.drum.radius, active: false };
    s.bus.direction = 0; stepBoss(s, 50);
    expect(s.bus.hp).toBe(s.bus.maxHp - bossConfig.drum.damage);
  });
  it('las acciones demoradas no atraviesan la tribuna cuando se esconde', () => {
    const s = createBoss(); advanceTo(s, 'laugh');
    useBossAction(s, 'refuerzos');
    s.boss.phase = 'hidden'; s.boss.leftMs = 5000;
    const hp = s.boss.hp; stepBoss(s, 1200);
    expect(s.boss.hp).toBe(hp);
  });
  it('el cansancio aumenta el daño y el boss puede morir únicamente expuesto', () => {
    const a = createBoss(), b = createBoss();
    a.boss.phase = 'laugh'; b.boss.phase = 'vulnerable';
    a.boss.leftMs = b.boss.leftMs = 5000;
    stepBoss(a, 50); stepBoss(b, 50);
    expect(bossConfig.hp - b.boss.hp).toBeCloseTo((bossConfig.hp - a.boss.hp) * bossConfig.vulnerableMultiplier);
    b.boss.hp = 1; b.bus.cooldownMs = 0; stepBoss(b, 50);
    expect(b.outcome).toBe('victory'); expect(b.earned).toBe(bossConfig.reward);
    const earned = b.earned; stepBoss(b, 1000); expect(b.earned).toBe(earned);
  });
  it('la derrota congela la simulación y no otorga victoria ni recompensa del boss', () => {
    const s = createBoss(); s.bus.hp = 1; s.bus.direction = 0; advanceTo(s, 'windup');
    stepBoss(s, bossConfig.phaseMs.stone);
    expect(s.outcome).toBe('defeat'); expect(s.boss.hp).toBeGreaterThan(0); expect(s.earned).toBe(0);
    const time = s.timeMs; stepBoss(s, 5000); expect(s.timeMs).toBe(time);
  });
  it('la simulación da el mismo resultado con cuadros grandes o pequeños', () => {
    const a = createBoss({ seed: 11 }), b = createBoss({ seed: 11 });
    stepBoss(a, 12000); for (let i = 0; i < 240; i++) stepBoss(b, 50);
    expect(a.bus).toEqual(b.bus); expect(a.boss).toEqual(b.boss);
  });
});

describe('mazo y monitos', () => {
  it('conserva costo, demora y recarga y no cobra acciones vacías', () => {
    const s = createBoss(); const coins = s.coins;
    expect(bossActionTargets(s, 'refuerzos')).toEqual([]);
    useBossAction(s, 'refuerzos'); expect(s.coins).toBe(coins);
    advanceTo(s, 'laugh'); const hp = s.boss.hp;
    useBossAction(s, 'refuerzos'); expect(s.coins).toBe(coins - balance.actions.refuerzos.cost);
    expect(s.boss.hp).toBe(hp);
    expect(useBossAction(s, 'refuerzos')).toBe('cooldown');
    stepBoss(s, balance.actions.refuerzos.delayMs); expect(s.boss.hp).toBeLessThan(hp);
  });
  it('todos los tipos tienen coeficientes para cada acción y el mapa tiene bonus', () => {
    for (const id of Object.keys(balance.actions)) {
      expect(bossConfig.actionCoefficients).toHaveProperty(id);
      for (const type of ['boss', ...MINION_KINDS]) expect(bossConfig.actionCoefficients[id as keyof typeof bossConfig.actionCoefficients]).toHaveProperty(type);
    }
    expect(progression.payout.firstClearBonus).toHaveLength(levels.length);
  });
  it('spawnea las tres variantes y respeta el límite', () => {
    const s = createBoss(); s.bus.hp = 1e9;
    stepBoss(s, bossConfig.spawnAfterMs + 50);
    expect(new Set(s.minions.map((m) => m.kind))).toEqual(new Set(MINION_KINDS));
    s.boss.phase = 'hidden'; s.boss.leftMs = 1e9; s.bus.cooldownMs = 1e9;
    stepBoss(s, 60000);
    expect(s.minions.length).toBeLessThanOrEqual(bossConfig.maxMinions);
  });
  it('el trepador se cuelga y las acciones lo pueden matar, pagando una sola vez', () => {
    const s = createBoss(); s.bus.direction = 0;
    s.minions = [enemy('trepador', 3, s.bus.progress)]; s.bus.cooldownMs = 1e9;
    stepBoss(s, 50); expect(s.minions[0].attached).toBe(true);
    useBossAction(s, 'bajar_hinchas'); stepBoss(s, 750);
    expect(s.minions[0].hp).toBe(0); expect(s.kills).toBe(1);
    expect(s.earned).toBe(bossConfig.minions.trepador.reward);
    stepBoss(s, 1000); expect(s.kills).toBe(1);
  });
  it('el abanderado aumenta cadencia, sin acumular apoyo ni atacar directamente', () => {
    const s = createBoss(); s.bus.direction = 0; s.bus.cooldownMs = 1e9;
    s.minions = [enemy('cascotero', 0, s.bus.progress), enemy('abanderado', 1, s.bus.progress), enemy('abanderado', 2, s.bus.progress)];
    stepBoss(s, 50);
    expect(s.minions[0].cooldownMs).toBeCloseTo(bossConfig.minions.cascotero.cooldownMs / bossConfig.buffMultiplier);
    expect(s.bus.hp).toBe(s.bus.maxHp - bossConfig.minions.cascotero.damage);
  });
  it('aturdir al boss tiene un tope y no permite congelar el patrón indefinidamente', () => {
    const s = createBoss(); advanceTo(s, 'laugh');
    s.coins = 1000; useBossAction(s, 'coimear_comisario'); stepBoss(s, 700);
    expect(s.boss.stunnedMs).toBeLessThanOrEqual(bossConfig.maxBossStunMs);
    expect(s.boss.stunnedMs).toBeGreaterThan(0);
  });
  it('un jugador que esquiva y usa el mazo gana; quedarse quieto pierde', () => {
    const wins = Array.from({ length: 5 }, (_, seed) => runHeadless(levels[3], 'greedy', { seed: seed + 1 }));
    expect(wins.every((r) => r.outcome === 'victory')).toBe(true);
    expect(wins.every((r) => r.timeMs > 60000 && r.timeMs < 240000)).toBe(true);
    expect(runHeadless(levels[3], 'idle').outcome).toBe('defeat');
  });
  it('el bot usa la misma entrada del jugador y no teletransporta el bus', () => {
    const s = createBoss(); advanceTo(s, 'windup'); const before = s.bus.progress;
    bossBot(s); expect(s.bus.progress).toBe(before); expect(Math.abs(s.bus.direction)).toBe(1);
  });
});
