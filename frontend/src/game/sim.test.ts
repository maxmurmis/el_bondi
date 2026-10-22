import { describe, expect, it } from 'vitest';
import { balance, type Balance } from './balance';
import type { LevelDef } from './levels';
import { actionTargets, chooseBranch, createSim, isLampPowered, nextFork, rewindBus, step, useAction } from './sim';
import { distance } from './levels';

const STRAIGHT: LevelDef = {
  id: 'recta',
  name: 'recta',
  description: '',
  cols: 30,
  rows: 10,
  difficulty: { hpMultiplier: 1, damageMultiplier: 1 },
  nodes: { s: [0, 5], e: [20, 5] },
  edges: [['s', 'e']],
  start: 's',
  exit: 'e',
  defenders: [],
  map: { x: 0, y: 0 },
};

const FORK: LevelDef = {
  ...STRAIGHT,
  id: 'fork',
  nodes: { s: [0, 5], a: [4, 5], up: [4, 1], down: [4, 9], j: [8, 1], k: [8, 9], e: [12, 5] },
  edges: [
    ['s', 'a'],
    ['a', 'up'],
    ['a', 'down'],
    ['up', 'j'],
    ['down', 'k'],
    ['j', 'e'],
    ['k', 'e'],
  ],
};

function withDefenders(defenders: LevelDef['defenders']): LevelDef {
  return { ...STRAIGHT, defenders };
}

function run(s: ReturnType<typeof createSim>, maxMs = 600_000) {
  while (s.outcome === 'playing' && s.timeMs < maxMs) step(s, 100);
}

/** A balance with a basic attack that cannot hurt anyone, to isolate defender behavior. */
function harmlessBus(): Balance {
  const b = structuredClone(balance);
  b.bus.basicAttack.damage = 0;
  return b;
}

describe('movimiento', () => {
  it('sin defensores el bondi llega al final y gana', () => {
    const s = createSim(STRAIGHT);
    run(s);
    expect(s.outcome).toBe('victory');
    const expectedMs = (20 / balance.bus.speedTilesPerSec) * 1000;
    expect(s.timeMs).toBeGreaterThanOrEqual(expectedMs - 100);
    expect(s.timeMs).toBeLessThanOrEqual(expectedMs + 100);
  });

  it('un paso grande no saltea el final', () => {
    const s = createSim(STRAIGHT);
    step(s, 1_000_000);
    expect(s.outcome).toBe('victory');
  });
});

describe('bifurcaciones', () => {
  it('nextFork devuelve la próxima bifurcación', () => {
    expect(nextFork(createSim(FORK))).toBe('a');
  });

  it('respeta la rama elegida', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createSim(FORK, { seed });
      chooseBranch(s, 'a', 'down');
      run(s);
      expect(s.outcome).toBe('victory');
      expect(s.events.find((e) => e.kind === 'forkTaken')).toEqual({ kind: 'forkTaken', node: 'a', to: 'down', random: false });
    }
  });

  it('rechaza una rama que no sale de esa bifurcación', () => {
    const s = createSim(FORK);
    expect(chooseBranch(s, 'a', 'e')).toBe(false);
  });

  it('sin elección, elige al azar y usa las dos ramas', () => {
    const taken = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const s = createSim(FORK, { seed });
      run(s);
      const ev = s.events.find((e) => e.kind === 'forkTaken');
      expect(ev).toMatchObject({ kind: 'forkTaken', node: 'a', random: true });
      taken.add((ev as { to: string }).to);
    }
    expect(taken).toEqual(new Set(['up', 'down']));
  });

  it('la misma semilla da la misma rama', () => {
    const pick = () => {
      const s = createSim(FORK, { seed: 7 });
      run(s);
      return s.events.find((e) => e.kind === 'forkTaken');
    };
    expect(pick()).toEqual(pick());
  });
});

describe('defensores', () => {
  it('un barra en rango le saca vida al bondi', () => {
    const s = createSim(withDefenders([{ type: 'barra', col: 2, row: 6 }]), { balance: harmlessBus() });
    step(s, 3000);
    expect(s.bus.hp).toBeLessThan(s.bus.maxHp);
  });

  it('un defensor aturdido no ataca', () => {
    const s = createSim(withDefenders([{ type: 'lider', col: 1, row: 7 }]), { balance: harmlessBus() });
    s.defenders[0].stunnedLeft = 60_000;
    step(s, 5000);
    expect(s.bus.hp).toBe(s.bus.maxHp);
  });

  it('el sindicalista frena al bondi', () => {
    const lvl = withDefenders([{ type: 'sindicalista', col: 1, row: 7 }]);
    const slowed = createSim(lvl, { balance: harmlessBus() });
    const free = createSim(STRAIGHT);
    step(slowed, 2000);
    step(free, 2000);
    expect(slowed.bus.slowed).toBe(true);
    expect(slowed.bus.pos.x).toBeLessThan(free.bus.pos.x);
  });

  it('el musicalizador potencia el daño de los vecinos', () => {
    const b = harmlessBus();
    const alone = createSim(withDefenders([{ type: 'lider', col: 1, row: 7 }]), { balance: b });
    const buffed = createSim(
      withDefenders([
        { type: 'lider', col: 1, row: 7 },
        { type: 'musicalizador', col: 1, row: 9 },
      ]),
      { balance: b },
    );
    step(alone, 100);
    step(buffed, 100);
    const lost = (s: typeof alone) => s.bus.maxHp - s.bus.hp;
    expect(lost(buffed)).toBeCloseTo(lost(alone) * balance.defenders.musicalizador.buffMultiplier!, 5);
  });

  it('el multiplicador de dificultad sube vida y daño', () => {
    const lvl = { ...withDefenders([{ type: 'barra' as const, col: 2, row: 7 }]), difficulty: { hpMultiplier: 2, damageMultiplier: 3 } };
    const s = createSim(lvl);
    expect(s.defenders[0].maxHp).toBe(balance.defenders.barra.hp * 2);
    expect(s.defenders[0].damage).toBe(balance.defenders.barra.damage * 3);
  });

  it('el Trapito golpea una sola vez y roba del bolsillo', () => {
    const s = createSim(withDefenders([{ type: 'trapito', col: 1, row: 6 }]), { balance: harmlessBus() });
    s.coins = 50;
    while (s.defenders[0].alive && s.outcome === 'playing') step(s, 100);
    expect(s.defenders[0].alive).toBe(false);
    expect(s.coins).toBe(50 - balance.defenders.trapito.stealCoins!);
    expect(s.events.some((e) => e.kind === 'trapitoTheft')).toBe(true);
  });

  it('el Cordón policial frena el bondi y bloquea refuerzos', () => {
    const s = createSim(withDefenders([{ type: 'cordon', col: 1, row: 6 }]), { balance: harmlessBus() });
    s.coins = 500;
    while (!s.bus.blocked && s.outcome === 'playing') step(s, 100);
    expect(s.bus.blocked).toBe(true);
    expect(useAction(s, 'refuerzos')).toBe('blocked');
  });

  it('el Loco del palo alcanza al bondi con daño melee', () => {
    const s = createSim(withDefenders([{ type: 'loco_palo', col: 1, row: 6 }]), { balance: harmlessBus() });
    step(s, 4000);
    expect(s.bus.hp).toBeLessThan(s.bus.maxHp);
  });
});

describe('aparición y movimiento', () => {
  const far = withDefenders([{ type: 'barra', col: 18, row: 7 }]);

  it('un defensor lejano está oculto: no ataca ni se puede apuntar', () => {
    const s = createSim(far, { balance: harmlessBus() });
    s.coins = 1000;
    step(s, 1000);
    expect(s.defenders[0].revealed).toBe(false);
    expect(actionTargets(s, 'refuerzos')).toEqual([]);
    expect(s.bus.hp).toBe(s.bus.maxHp);
  });

  it('aparece cuando el bondi se acerca a su radio', () => {
    const s = createSim(far, { balance: harmlessBus() });
    const reveal = balance.defenders.barra.revealTiles;
    while (!s.defenders[0].revealed && s.outcome === 'playing') {
      expect(distance(s.bus.pos, s.defenders[0].home)).toBeGreaterThan(reveal - 0.1);
      step(s, 50);
    }
    expect(s.events.some((e) => e.kind === 'defenderRevealed')).toBe(true);
    expect(distance(s.bus.pos, s.defenders[0].home)).toBeLessThanOrEqual(reveal);
  });

  it('se mueve pero nunca sale de su radio de influencia', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const s = createSim(withDefenders([{ type: 'sindicalista', col: 10, row: 8 }]), { seed, balance: harmlessBus() });
      let moved = false;
      while (s.outcome === 'playing') {
        step(s, 100);
        const d = s.defenders[0];
        if (distance(d.pos, d.home) > 0.01) moved = true;
        expect(distance(d.pos, d.home)).toBeLessThanOrEqual(balance.defenders.sindicalista.leashTiles + 1e-6);
      }
      expect(moved).toBe(true);
    }
  });

  it('persigue al bondi cuando pasa cerca', () => {
    const s = createSim(withDefenders([{ type: 'barra', col: 10, row: 8 }]), { balance: harmlessBus() });
    while (s.bus.pos.x < 10) step(s, 100);
    // The bus runs along row 5, above the defender's home at row 8: chasing pulls it up.
    expect(s.defenders[0].pos.y).toBeLessThan(8 - 1);
  });

  it('aturdido no se mueve', () => {
    const s = createSim(withDefenders([{ type: 'barra', col: 2, row: 8 }]), { balance: harmlessBus() });
    step(s, 1);
    s.defenders[0].stunnedLeft = 60_000;
    const pos = { ...s.defenders[0].pos };
    step(s, 3000);
    expect(s.defenders[0].pos).toEqual(pos);
  });
});

describe('ataque básico y monedas', () => {
  it('el ataque básico mata a un barra y paga la recompensa', () => {
    const s = createSim(withDefenders([{ type: 'barra', col: 2, row: 6 }]));
    run(s);
    expect(s.defenders[0].alive).toBe(false);
    expect(s.coins).toBe(balance.defenders.barra.reward);
    expect(s.kills).toBe(1);
  });
});

describe('acciones', () => {
  const lvl = withDefenders([
    { type: 'barra', col: 1, row: 6 },
    { type: 'lider', col: 2, row: 7 },
  ]);

  it('sin monedas no se puede usar', () => {
    const s = createSim(lvl);
    expect(useAction(s, 'bajar_hinchas')).toBe('no_coins');
  });

  it('una acción fuera del mazo no se puede usar', () => {
    const s = createSim(lvl, { deck: ['bajar_hinchas', 'refuerzos', 'cortar_luz', 'jueguitos'] });
    s.coins = 1000;
    expect(useAction(s, 'presidente_fifa')).toBe('not_in_deck');
  });

  it('cobra, aplica poder × coeficiente y entra en recarga', () => {
    const s = createSim(lvl, { balance: harmlessBus() });
    step(s, 1);
    s.coins = 100;
    const action = balance.actions.bajar_hinchas;
    expect(useAction(s, 'bajar_hinchas')).toBe('ok');
    expect(s.coins).toBe(100 - action.cost);
    expect(s.defenders[0].alive).toBe(true);
    step(s, action.delayMs);
    expect(s.coins).toBe(100 - action.cost + balance.defenders.barra.reward);
    expect(s.defenders[0].alive).toBe(false);
    const liderDamage = action.power * balance.coefficients.bajar_hinchas.lider;
    expect(s.defenders[1].hp).toBeCloseTo(s.defenders[1].maxHp - liderDamage, 5);
    expect(useAction(s, 'bajar_hinchas')).toBe('cooldown');
    step(s, action.cooldownMs - action.delayMs);
    expect(useAction(s, 'bajar_hinchas')).toBe('ok');
  });

  it('coimear al comisario aturde al defensor más peligroso', () => {
    const s = createSim(lvl, { balance: harmlessBus() });
    step(s, 1);
    s.coins = 100;
    expect(useAction(s, 'coimear_comisario')).toBe('ok');
    step(s, balance.actions.coimear_comisario.delayMs);
    expect(s.defenders[1].stunnedLeft).toBeGreaterThan(0);
    expect(s.defenders[0].stunnedLeft).toBe(0);
  });

  it('cortar la luz aturde a todos en el radio', () => {
    const s = createSim(lvl, { balance: harmlessBus(), deck: ['bajar_hinchas', 'refuerzos', 'cortar_luz', 'jueguitos'] });
    step(s, 1);
    s.coins = 100;
    expect(useAction(s, 'cortar_luz')).toBe('ok');
    step(s, balance.actions.cortar_luz.delayMs);
    expect(s.defenders.every((d) => d.stunnedLeft > 0)).toBe(true);
  });

  it('el efecto cae cuando llega la animación, no al usarla', () => {
    const s = createSim(lvl, { balance: harmlessBus() });
    step(s, 1);
    s.coins = 100;
    const action = balance.actions.refuerzos;
    useAction(s, 'refuerzos');
    step(s, action.delayMs - 50);
    expect(s.defenders[0].hp).toBe(s.defenders[0].maxHp);
    step(s, 50);
    expect(s.events.some((e) => e.kind === 'actionLanded' && e.action === 'refuerzos')).toBe(true);
    expect(s.defenders[0].hp).toBeLessThan(s.defenders[0].maxHp);
  });

  it('un móvil del canal fallado suma peaje a cada carta', () => {
    const s = createSim(lvl, { balance: harmlessBus() });
    step(s, 1);
    s.coins = 100;
    s.cardTax = 12;
    expect(useAction(s, 'bajar_hinchas')).toBe('ok');
    expect(s.coins).toBe(100 - balance.actions.bajar_hinchas.cost - 12);
  });
});

describe('retroceso', () => {
  it('el impacto del Gordo Ventilador retrocede el bondi dos cuadras', () => {
    const s = createSim(STRAIGHT);
    step(s, 6000);
    const before = s.bus.pos.x;
    rewindBus(s, 2);
    expect(s.bus.pos.x).toBeCloseTo(before - 2, 4);
  });
});

describe('blindaje', () => {
  it('reduce el daño recibido en la proporción del blindaje', () => {
    const lvl = withDefenders([{ type: 'lider', col: 1, row: 7 }]);
    const plain = createSim(lvl, { balance: harmlessBus() });
    const armored = harmlessBus();
    armored.bus.armor = 0.25;
    const tank = createSim(lvl, { balance: armored });
    step(plain, 100);
    step(tank, 100);
    expect(tank.bus.maxHp - tank.bus.hp).toBeCloseTo((plain.bus.maxHp - plain.bus.hp) * 0.75, 5);
  });
});

describe('ganancia de la partida', () => {
  it('earned suma lo ganado aunque se gaste', () => {
    const s = createSim(withDefenders([{ type: 'barra', col: 2, row: 6 }]));
    run(s);
    s.coins = 0;
    expect(s.earned).toBe(balance.defenders.barra.reward);
  });
});

describe('derrota', () => {
  it('con vida 1 el primer disparo lo mata', () => {
    const s = createSim(withDefenders([{ type: 'lider', col: 1, row: 7 }]), { balance: harmlessBus() });
    s.bus.hp = 1;
    step(s, 200);
    expect(s.outcome).toBe('defeat');
    expect(s.bus.hp).toBe(0);
  });
});

describe('oleadas y efectos nuevos', () => {
  it('refuerzos alcanza como máximo cuatro enemigos y deja al resto intacto', () => {
    const crowd = Array.from({ length: 8 }, (_, i) => ({ type: 'barra' as const, col: i % 4, row: 6 + Math.floor(i / 4) }));
    const s = createSim(withDefenders(crowd), { balance: harmlessBus() });
    step(s, 1); s.coins = 100;
    expect(actionTargets(s, 'refuerzos')).toHaveLength(4);
    expect(useAction(s, 'refuerzos')).toBe('ok');
    step(s, balance.actions.refuerzos.delayMs);
    expect(s.defenders.filter((d) => !d.alive)).toHaveLength(4);
    expect(s.defenders.filter((d) => d.alive).every((d) => d.hp === d.maxHp)).toBe(true);
  });
  it('las variantes de piel no cambian vida, daño ni comportamiento de combate', () => {
    const s = createSim(withDefenders([0, 1, 2].map((variant) => ({ type: 'barra', col: 1, row: variant + 6, variant }))));
    expect(s.defenders.map((d) => d.variant)).toEqual([0, 1, 2]);
    expect(new Set(s.defenders.map((d) => d.hp)).size).toBe(1);
    expect(new Set(s.defenders.map((d) => d.damage)).size).toBe(1);
  });
  it('cortar luz apaga solo los faroles cercanos al lugar de la acción y luego los restaura', () => {
    const s = createSim(STRAIGHT, { balance: harmlessBus(), deck: ['cortar_luz'] });
    s.coins = 100;
    const near = { x: 1, y: 5 }, far = { x: 20, y: 5 };
    useAction(s, 'cortar_luz');
    expect(isLampPowered(s, near)).toBe(true);
    step(s, balance.actions.cortar_luz.delayMs);
    expect(isLampPowered(s, near)).toBe(false);
    expect(isLampPowered(s, far)).toBe(true);
    step(s, balance.actions.cortar_luz.power - 50);
    expect(isLampPowered(s, near)).toBe(false);
    step(s, 50);
    expect(isLampPowered(s, near)).toBe(true);
  });
});
