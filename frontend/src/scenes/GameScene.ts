import Phaser from 'phaser';
import { greedyTurn } from '../game/autoplay';
import { balance } from '../game/balance';
import { gridToScreen, TILE_H, TILE_W } from '../game/iso';
import { levels, nodePoint, outgoing, type LevelDef, type Point } from '../game/levels';
import { applyRunResult, applyUpgrades, isLevelUnlocked, progression } from '../game/progression';
import { actionTargets, chooseBranch, createSim, drainEvents, nextFork, step, useAction, type SimState } from '../game/sim';
import { getProgress, setProgress } from './store';
import { COLORS, DEFENDER_LOOK, FONT } from './theme';
import { money } from './ui';

interface GameData {
  levelIndex: number;
  deck: string[];
}

interface Flash {
  from: Point;
  to: Point;
  color: number;
  ttl: number;
}

const ISO_RADIUS_X = (TILE_W / 2) * Math.SQRT2;
const ISO_RADIUS_Y = (TILE_H / 2) * Math.SQRT2;
const MAX_FRAME_MS = 100;

/** One run of one level. Reads SimState every frame and renders it with placeholder shapes. */
export class GameScene extends Phaser.Scene {
  private levelIndex = 0;
  private level!: LevelDef;
  private sim!: SimState;
  private origin: Point = { x: 0, y: 0 };
  private dynamic!: Phaser.GameObjects.Graphics;
  private bus!: Phaser.GameObjects.Container;
  private hud!: Phaser.GameObjects.Text;
  private hpBar!: Phaser.GameObjects.Graphics;
  private forkHint!: Phaser.GameObjects.Text;
  private buttons: Array<{ id: string; box: Phaser.GameObjects.Rectangle; cd: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text }> = [];
  private arrows: Phaser.GameObjects.Triangle[] = [];
  private arrowsFork: string | null = null;
  private labels: Phaser.GameObjects.Text[] = [];
  private flashes: Flash[] = [];
  private hoverAction: string | null = null;
  private debug = false;
  private speed = 1;
  private paused = false;
  private ended = false;

  constructor() {
    super('game');
  }

  init(data: GameData) {
    this.levelIndex = data.levelIndex;
    this.level = levels[data.levelIndex];
    const upgraded = applyUpgrades(balance, getProgress(this));
    this.sim = createSim(this.level, { deck: data.deck, seed: Math.floor(Math.random() * 1e9), balance: upgraded });
    this.buttons = [];
    this.arrows = [];
    this.arrowsFork = null;
    this.labels = [];
    this.flashes = [];
    this.hoverAction = null;
    this.paused = false;
    this.ended = false;
  }

  private toScreen(p: Point): Point {
    return gridToScreen(p.x, p.y, this.origin.x, this.origin.y);
  }

  create() {
    const { cols, rows } = this.level;
    this.origin = { x: rows * (TILE_W / 2) + 200, y: 160 };
    const worldW = (cols + rows) * (TILE_W / 2) + 400;
    const worldH = (cols + rows) * (TILE_H / 2) + 400;
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    this.drawGround();
    this.dynamic = this.add.graphics().setDepth(10);
    this.level.defenders.forEach((d, i) => {
      const look = DEFENDER_LOOK[d.type];
      const p = this.toScreen({ x: d.col, y: d.row });
      this.labels[i] = this.add
        .text(p.x, p.y - look.radius, look.label, { fontFamily: FONT, fontSize: '11px', color: '#fff', fontStyle: 'bold' })
        .setOrigin(0.5)
        .setDepth(12);
    });

    this.bus = this.add.container(0, 0).setDepth(20);
    const body = this.add.rectangle(0, -12, 46, 22, COLORS.river).setStrokeStyle(2, 0xffffff);
    const band = this.add.line(0, 0, -12, -22, 10, -1, 0xffffff).setLineWidth(4).setOrigin(0);
    this.bus.add([body, band]);
    this.cameras.main.startFollow(this.bus, true, 0.08, 0.08);

    this.buildHud();
    this.bindKeys();
    this.render();
  }

  private drawGround() {
    const g = this.add.graphics().setDepth(0);
    for (let c = 0; c < this.level.cols; c++) {
      for (let r = 0; r < this.level.rows; r++) {
        const { x, y } = this.toScreen({ x: c, y: r });
        const pts = [
          new Phaser.Math.Vector2(x, y - TILE_H / 2),
          new Phaser.Math.Vector2(x + TILE_W / 2, y),
          new Phaser.Math.Vector2(x, y + TILE_H / 2),
          new Phaser.Math.Vector2(x - TILE_W / 2, y),
        ];
        g.fillStyle((c + r) % 2 ? COLORS.tileA : COLORS.tileB, 1);
        g.fillPoints(pts, true);
        g.lineStyle(1, COLORS.tileLine, 1);
        g.strokePoints(pts, true);
      }
    }
    g.lineStyle(14, COLORS.street, 1);
    for (const [from, to] of this.level.edges) {
      const a = this.toScreen(nodePoint(this.level, from));
      const b = this.toScreen(nodePoint(this.level, to));
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
    const exit = this.toScreen(nodePoint(this.level, this.level.exit));
    g.fillStyle(0x2e7d32, 1).fillCircle(exit.x, exit.y, 16);
    this.add.text(exit.x, exit.y - 34, 'LLEGADA', { fontFamily: FONT, fontSize: '14px', color: COLORS.good, fontStyle: 'bold' }).setOrigin(0.5).setDepth(5);
  }

  private buildHud() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.add.rectangle(0, 0, w, 64, 0x000000, 0.55).setOrigin(0).setScrollFactor(0).setDepth(100);
    this.hud = this.add.text(16, 10, '', { fontFamily: FONT, fontSize: '16px', color: COLORS.text }).setScrollFactor(0).setDepth(101);
    this.hpBar = this.add.graphics().setScrollFactor(0).setDepth(101);
    this.add
      .text(w - 16, 12, '1-4 acciones · D debug · F x2 · P pausa · R reiniciar · Esc menú', { fontFamily: FONT, fontSize: '13px', color: COLORS.muted })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(101);
    this.forkHint = this.add
      .text(w / 2, 80, '', { fontFamily: FONT, fontSize: '16px', color: COLORS.gold, backgroundColor: '#000000aa', padding: { x: 10, y: 6 } })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(101);

    const bw = 250;
    const gap = 14;
    const total = this.sim.deck.length * bw + (this.sim.deck.length - 1) * gap;
    this.sim.deck.forEach((id, i) => {
      const a = this.sim.balance.actions[id];
      const x = (w - total) / 2 + i * (bw + gap);
      const y = h - 84;
      const box = this.add.rectangle(x, y, bw, 70, 0x2b303b).setOrigin(0).setStrokeStyle(2, 0x4a5262).setScrollFactor(0).setDepth(100);
      const cd = this.add.rectangle(x, y, bw, 70, 0x000000, 0.6).setOrigin(0).setScrollFactor(0).setDepth(101);
      const label = this.add
        .text(x + 12, y + 10, `[${i + 1}] ${a.name}\n$${a.cost} · recarga ${a.cooldownMs / 1000}s`, {
          fontFamily: FONT,
          fontSize: '14px',
          color: COLORS.text,
        })
        .setScrollFactor(0)
        .setDepth(102);
      box.setInteractive({ useHandCursor: true });
      box.on('pointerdown', () => this.fire(id));
      box.on('pointerover', () => (this.hoverAction = id));
      box.on('pointerout', () => (this.hoverAction = null));
      this.buttons.push({ id, box, cd, label });
    });
  }

  private bindKeys() {
    const kb = this.input.keyboard!;
    this.sim.deck.forEach((id, i) => kb.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][i]}`, () => this.fire(id)));
    kb.on('keydown-D', () => (this.debug = !this.debug));
    kb.on('keydown-F', () => (this.speed = this.speed === 1 ? 2 : 1));
    kb.on('keydown-P', () => (this.paused = !this.paused));
    kb.on('keydown-R', () => this.scene.restart({ levelIndex: this.levelIndex, deck: this.sim.deck }));
    kb.on('keydown-ESC', () => this.scene.start('menu'));
    kb.on('keydown-N', () => {
      if (this.ended && this.levelIndex + 1 < levels.length && isLevelUnlocked(getProgress(this), this.levelIndex + 1)) {
        this.scene.start('game', { levelIndex: this.levelIndex + 1, deck: this.sim.deck });
      }
    });
  }

  private fire(id: string) {
    if (this.paused) return;
    const r = useAction(this.sim, id);
    const msg = { cooldown: 'En recarga', no_coins: 'Faltan monedas', not_in_deck: '', finished: '', ok: '' }[r];
    if (msg) this.floatText(this.sim.bus.pos, msg, COLORS.bad);
  }

  update(_time: number, delta: number) {
    if (!this.paused && !this.ended) {
      if (this.registry.get('demo')) greedyTurn(this.sim);
      step(this.sim, Math.min(delta, MAX_FRAME_MS) * this.speed);
    }
    this.consumeEvents();
    this.flashes = this.flashes.filter((f) => (f.ttl -= delta) > 0);
    this.render();
    if (this.sim.outcome !== 'playing' && !this.ended) this.showEnd();
  }

  private consumeEvents() {
    const s = this.sim;
    for (const e of drainEvents(s)) {
      if (e.kind === 'busShot') {
        this.flashes.push({ from: s.bus.pos, to: s.defenders[e.target].pos, color: 0xffffff, ttl: 120 });
      } else if (e.kind === 'defenderShot') {
        const color = s.defenders[e.source].type === 'balconero' ? 0xce93d8 : 0x64b5f6;
        this.flashes.push({ from: s.defenders[e.source].pos, to: s.bus.pos, color, ttl: 120 });
      } else if (e.kind === 'defenderKilled') {
        this.floatText(s.defenders[e.target].pos, `+$${e.reward}`, COLORS.gold);
      } else if (e.kind === 'actionUsed') {
        this.floatText(s.bus.pos, s.balance.actions[e.action].name + '!', COLORS.good, 22);
        for (const id of e.targets) this.flashes.push({ from: s.bus.pos, to: s.defenders[id].pos, color: 0x69f0ae, ttl: 350 });
      } else if (e.kind === 'forkTaken' && e.random) {
        this.floatText(s.bus.pos, '¡Al azar!', COLORS.gold, 20);
      }
    }
  }

  private floatText(p: Point, text: string, color: string, size = 16) {
    const sp = this.toScreen(p);
    const t = this.add
      .text(sp.x, sp.y - 40, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold', stroke: '#000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(50);
    this.tweens.add({ targets: t, y: sp.y - 90, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  private render() {
    const s = this.sim;
    const g = this.dynamic;
    g.clear();

    const busScreen = this.toScreen(s.bus.pos);
    this.bus.setPosition(busScreen.x, busScreen.y);

    const range = (p: Point, tiles: number, color: number, alpha: number) => {
      const sp = this.toScreen(p);
      g.lineStyle(2, color, alpha).strokeEllipse(sp.x, sp.y, 2 * tiles * ISO_RADIUS_X, 2 * tiles * ISO_RADIUS_Y);
    };

    if (this.hoverAction) {
      range(s.bus.pos, s.balance.actions[this.hoverAction].radiusTiles, 0x69f0ae, 0.9);
      for (const t of actionTargets(s, this.hoverAction)) {
        const sp = this.toScreen(t.defender.pos);
        g.lineStyle(3, 0x69f0ae, 1).strokeCircle(sp.x, sp.y, DEFENDER_LOOK[t.defender.type].radius + 6);
      }
    }
    if (this.debug) range(s.bus.pos, s.balance.bus.basicAttack.rangeTiles, 0xffffff, 0.5);

    const order = [...s.defenders].sort((a, b) => a.pos.x + a.pos.y - (b.pos.x + b.pos.y));
    for (const d of order) {
      const look = DEFENDER_LOOK[d.type];
      const sp = this.toScreen(d.pos);
      const cy = sp.y - look.radius;
      const label = this.labels[d.id];
      if (!d.alive) {
        g.lineStyle(3, 0x555b66, 1);
        g.lineBetween(sp.x - 6, sp.y - 6, sp.x + 6, sp.y + 6).lineBetween(sp.x - 6, sp.y + 6, sp.x + 6, sp.y - 6);
        label.setVisible(false);
        continue;
      }
      g.fillStyle(0x000000, 0.3).fillEllipse(sp.x, sp.y, look.radius * 2.2, look.radius);
      g.fillStyle(look.color, 1).fillCircle(sp.x, cy, look.radius);
      g.lineStyle(2, d.stunnedLeft > 0 ? 0x69f0ae : 0xffd54f, 1).strokeCircle(sp.x, cy, look.radius);
      label.setText(d.stunnedLeft > 0 ? 'zz' : DEFENDER_LOOK[d.type].label);
      const bw = 30;
      g.fillStyle(0x000000, 0.7).fillRect(sp.x - bw / 2, cy - look.radius - 10, bw, 5);
      g.fillStyle(0x66bb6a, 1).fillRect(sp.x - bw / 2, cy - look.radius - 10, (bw * d.hp) / d.maxHp, 5);
      if (this.debug) range(d.pos, s.balance.defenders[d.type].rangeTiles, look.color, 0.6);
    }

    for (const f of this.flashes) {
      const a = this.toScreen(f.from);
      const b = this.toScreen(f.to);
      g.lineStyle(3, f.color, Math.min(1, f.ttl / 120)).lineBetween(a.x, a.y - 14, b.x, b.y - 14);
    }

    this.renderForkArrows();
    this.renderHud();
  }

  private renderForkArrows() {
    const fork = this.sim.outcome === 'playing' ? nextFork(this.sim) : null;
    if (fork !== this.arrowsFork) {
      this.arrows.forEach((a) => a.destroy());
      this.arrows = [];
      this.arrowsFork = fork;
      if (fork) {
        const f = nodePoint(this.level, fork);
        for (const to of outgoing(this.level, fork)) {
          const t = nodePoint(this.level, to);
          const len = Math.hypot(t.x - f.x, t.y - f.y);
          const tip = { x: f.x + ((t.x - f.x) / len) * 1.6, y: f.y + ((t.y - f.y) / len) * 1.6 };
          const base = this.toScreen(f);
          const head = this.toScreen(tip);
          const ang = Math.atan2(head.y - base.y, head.x - base.x);
          const arrow = this.add.triangle(head.x, head.y, 0, -12, 24, 0, 0, 12, 0xffffff).setDepth(30).setRotation(ang);
          arrow.setInteractive({ useHandCursor: true });
          arrow.on('pointerdown', () => chooseBranch(this.sim, fork, to));
          arrow.setData('to', to);
          this.arrows.push(arrow);
        }
      }
    }
    const chosen = fork ? this.sim.choices[fork] : undefined;
    const pulse = 0.6 + 0.4 * Math.sin(this.time.now / 150);
    for (const a of this.arrows) {
      const isChosen = a.getData('to') === chosen;
      a.setFillStyle(isChosen ? 0xffd54f : 0xffffff, isChosen ? 1 : chosen ? 0.35 : pulse);
      a.setScale(isChosen ? 1.3 : 1);
    }
    this.forkHint.setText(
      fork ? (chosen ? 'Rama elegida. Podés cambiarla hasta llegar.' : 'Bifurcación adelante: click en una flecha o el bondi elige al azar') : '',
    );
    this.forkHint.setVisible(!!fork);
  }

  private renderHud() {
    const s = this.sim;
    const secs = Math.floor(s.timeMs / 1000);
    const flags = [this.speed === 2 ? 'x2' : '', this.paused ? 'PAUSA' : '', s.bus.slowed ? 'frenado por el sindicalista' : '']
      .filter(Boolean)
      .join(' · ');
    this.hud.setText(
      `${this.level.name}     $${s.coins}     ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}     ` +
        `derribados ${s.kills}/${s.defenders.length}${flags ? '     ' + flags : ''}`,
    );
    const hp = this.hpBar;
    hp.clear();
    hp.fillStyle(0x000000, 0.8).fillRect(16, 38, 300, 14);
    const frac = s.bus.hp / s.bus.maxHp;
    hp.fillStyle(frac > 0.5 ? 0x66bb6a : frac > 0.25 ? 0xffa726 : 0xef5350, 1).fillRect(16, 38, 300 * frac, 14);

    for (const b of this.buttons) {
      const a = s.balance.actions[b.id];
      const cdFrac = s.actionCooldownLeft[b.id] / a.cooldownMs;
      b.cd.setDisplaySize(b.box.width, Math.max(0.001, b.box.height * cdFrac));
      const affordable = s.coins >= a.cost;
      b.label.setAlpha(affordable ? 1 : 0.45);
      b.box.setStrokeStyle(2, affordable && cdFrac === 0 ? 0x69f0ae : 0x4a5262);
    }
  }

  private showEnd() {
    this.ended = true;
    const w = this.scale.width;
    const h = this.scale.height;
    const s = this.sim;
    const win = s.outcome === 'victory';
    const { progress, payout } = applyRunResult(getProgress(this), this.levelIndex, s.outcome, s.earned);
    setProgress(this, progress);
    this.add.rectangle(0, 0, w, h, 0x000000, 0.7).setOrigin(0).setScrollFactor(0).setDepth(200);
    this.add
      .text(w / 2, h / 2 - 90, win ? '¡Llegaste! Con vos a todas partes.' : 'Te bajaron del bondi.', {
        fontFamily: FONT,
        fontSize: '40px',
        color: win ? COLORS.good : COLORS.bad,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);
    this.add
      .text(w / 2, h / 2 - 30, `Vida ${Math.round(s.bus.hp)}/${s.bus.maxHp} · derribados ${s.kills}/${s.defenders.length} · $${s.coins} · ${Math.round(s.timeMs / 1000)} s`, {
        fontFamily: FONT,
        fontSize: '18px',
        color: COLORS.text,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);
    const cur = progression.currency;
    const paid =
      `Cobraste ${money(cur.symbol, payout.dollars)}` +
      (payout.firstClear ? ` (incluye ${money(cur.symbol, progression.payout.firstClearBonus[this.levelIndex])} por la primera victoria)` : '') +
      (win ? '' : ' · perdiendo se cobra la mitad') +
      `  ·  Total: ${money(cur.symbol, progress.dollars)}`;
    this.add.text(w / 2, h / 2 + 4, paid, { fontFamily: FONT, fontSize: '18px', color: COLORS.gold }).setOrigin(0.5).setScrollFactor(0).setDepth(201);
    const options: Array<[string, () => void]> = [['Reintentar (R)', () => this.scene.restart({ levelIndex: this.levelIndex, deck: s.deck })]];
    if (this.levelIndex + 1 < levels.length && isLevelUnlocked(progress, this.levelIndex + 1)) {
      options.push(['Siguiente nivel (N)', () => this.scene.start('game', { levelIndex: this.levelIndex + 1, deck: s.deck })]);
    }
    options.push(['Taller (T)', () => this.scene.start('shop')]);
    options.push(['Menú (Esc)', () => this.scene.start('menu')]);
    this.input.keyboard?.on('keydown-T', () => this.scene.start('shop'));
    options.forEach(([text, cb], i) => {
      const x = w / 2 + (i - (options.length - 1) / 2) * 240;
      const btn = this.add.rectangle(x, h / 2 + 70, 220, 50, 0x2b303b).setStrokeStyle(2, 0xffffff).setScrollFactor(0).setDepth(201);
      this.add.text(x, h / 2 + 70, text, { fontFamily: FONT, fontSize: '16px', color: COLORS.text }).setOrigin(0.5).setScrollFactor(0).setDepth(202);
      btn.setInteractive({ useHandCursor: true }).on('pointerdown', cb);
    });
  }
}
