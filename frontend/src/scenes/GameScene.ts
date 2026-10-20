import Phaser from 'phaser';
import { greedyTurn } from '../game/autoplay';
import { balance } from '../game/balance';
import { decorations, GROUND_MARGIN, isAlley, isStreet } from '../game/decor';
import { gridToScreen, TILE_H, TILE_W } from '../game/iso';
import { levels, nodePoint, outgoing, type LevelDef, type Point } from '../game/levels';
import { applyRunResult, applyUpgrades, isLevelUnlocked, progression } from '../game/progression';
import { actionTargets, chooseBranch, createSim, drainEvents, nextFork, step, useAction, type SimState } from '../game/sim';
import { pickFrase } from '../game/frases';
import { playActionFx } from './actionFx';
import { drawHouse, drawLamp, drawStadium, hasTexture, sprite } from './draw';
import { getProgress, getTeam, setProgress } from './store';
import { teamTexture } from './teamPaint';
import { COLORS, DEFENDER_LOOK, DEPTH, FONT } from './theme';
import { muteButton } from './muteButton';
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

/*
 * One run of one level. Reads SimState every frame and renders it.
 * Each visual uses its sprite when the PNG exists (see assetSpecs.ts) and a placeholder shape when not.
 *
 *   ground (render texture, once) ─ tiles or diamonds, street
 *   world  (depth = screen y)      ─ houses, lamps, stadium, defenders, bus
 *   overlay                        ─ hp bars, shots, ranges, placeholder defenders
 *   hud                            ─ top bar, deck buttons, fork hint, end screen
 */
export class GameScene extends Phaser.Scene {
  private levelIndex = 0;
  private level!: LevelDef;
  private sim!: SimState;
  private origin: Point = { x: 0, y: 0 };
  private overlay!: Phaser.GameObjects.Graphics;
  private bus!: Phaser.GameObjects.Container;
  private busSprite: Phaser.GameObjects.Image | null = null;
  /** Bus textures repainted in the team colors, by direction. */
  private busKeys: Record<'bondi_se' | 'bondi_ne', string> = { bondi_se: 'bondi_se', bondi_ne: 'bondi_ne' };
  private busDisplay = 0;
  private defenderSprites: Array<Phaser.GameObjects.Image | null> = [];
  private decor: Array<{ obj: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics; x: number; y: number; tall: boolean }> = [];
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
    this.defenderSprites = [];
    this.decor = [];
    this.busSprite = null;
    this.hoverAction = null;
    this.paused = false;
    this.ended = false;
  }

  private toScreen(p: Point): Point {
    return gridToScreen(p.x, p.y, this.origin.x, this.origin.y);
  }

  create() {
    const { cols, rows } = this.level;
    this.origin = { x: rows * (TILE_W / 2) + 200, y: 260 };
    const worldW = (cols + rows) * (TILE_W / 2) + 400;
    const worldH = (cols + rows) * (TILE_H / 2) + 500;
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBackgroundColor(0xb9ab8f);

    this.drawGround(worldW, worldH);
    this.drawDecor();
    this.overlay = this.add.graphics().setDepth(DEPTH.overlay);

    this.level.defenders.forEach((d, i) => {
      const look = DEFENDER_LOOK[d.type];
      const p = this.toScreen({ x: d.col, y: d.row });
      this.defenderSprites[i] = hasTexture(this, d.type) ? sprite(this, d.type, p.x, p.y).setVisible(false) : null;
      this.labels[i] = this.add
        .text(p.x, p.y - look.radius, look.label, { fontFamily: FONT, fontSize: '11px', color: '#fff', fontStyle: 'bold' })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay + 1)
        .setVisible(false);
    });

    this.bus = this.add.container(0, 0);
    const colores = getTeam(this).colores;
    this.busKeys = { bondi_se: teamTexture(this, 'bondi_se', colores) ?? 'bondi_se', bondi_ne: teamTexture(this, 'bondi_ne', colores) ?? 'bondi_ne' };
    if (hasTexture(this, 'bondi_se')) {
      this.busSprite = sprite(this, 'bondi_se', 0, 6);
      this.busDisplay = this.busSprite.displayHeight;
      this.setBusTexture(this.busKeys.bondi_se);
      this.bus.add(this.busSprite);
    } else {
      const [main, accent] = colores.map((c) => parseInt(c.slice(1), 16));
      const body = this.add.rectangle(0, -12, 46, 22, main).setStrokeStyle(2, accent);
      const band = this.add.line(0, 0, -12, -22, 10, -1, accent).setLineWidth(4).setOrigin(0);
      this.bus.add([body, band]);
    }
    this.cameras.main.startFollow(this.bus, true, 0.08, 0.08);

    this.buildHud();
    this.bindKeys();
    this.render();
  }

  /** Tile the whole world rectangle, not only the level grid: past the grid it is sidewalk and side streets. */
  private drawGround(worldW: number, worldH: number) {
    const rt = this.add.renderTexture(0, 0, worldW, worldH).setOrigin(0).setDepth(DEPTH.ground);
    const useTiles = hasTexture(this, 'suelo_1') && hasTexture(this, 'calle');
    const g = this.make.graphics({}, false);
    const M = GROUND_MARGIN;
    for (let c = -M; c < this.level.cols + M; c++) {
      for (let r = -M; r < this.level.rows + M; r++) {
        const { x, y } = this.toScreen({ x: c, y: r });
        if (x < -TILE_W || y < -TILE_H || x > worldW + TILE_W || y > worldH + TILE_H) continue;
        const inGrid = c >= 0 && r >= 0 && c < this.level.cols && r < this.level.rows;
        const street = inGrid ? isStreet(this.level, c, r) : isAlley(this.level, c, r);
        if (useTiles) {
          const key = street ? 'calle' : (((c * 7 + r * 13) % 5) + 5) % 5 === 0 && hasTexture(this, 'suelo_2') ? 'suelo_2' : 'suelo_1';
          const img = this.make.image({ key, add: false }).setScale(TILE_W / 256);
          rt.draw(img, x, y);
          img.destroy();
          continue;
        }
        const pts = [
          new Phaser.Math.Vector2(x, y - TILE_H / 2),
          new Phaser.Math.Vector2(x + TILE_W / 2, y),
          new Phaser.Math.Vector2(x, y + TILE_H / 2),
          new Phaser.Math.Vector2(x - TILE_W / 2, y),
        ];
        g.fillStyle(street ? ((c + r) % 2 ? 0x8d8d8d : 0x9e9e9e) : (c + r) % 2 ? 0xc8b48a : 0xd4c29c, 1);
        g.fillPoints(pts, true);
        g.lineStyle(1, 0x000000, 0.12);
        g.strokePoints(pts, true);
      }
    }
    if (!useTiles) rt.draw(g, 0, 0);
    g.destroy();
    const exit = this.toScreen(nodePoint(this.level, this.level.exit));
    this.add.circle(exit.x, exit.y, 16, 0x2e7d32).setDepth(DEPTH.world + exit.y - 1);
  }

  /** A house stands on its 2×2 lot, anchored at the lot's front corner and sorted by the lot center. */
  private drawDecor() {
    decorations(this.level).forEach((d, i) => {
      const { x, y } = this.toScreen({ x: d.col, y: d.row });
      const depth = DEPTH.world + y;
      const house = d.kind.startsWith('casa');
      const tall = d.kind !== 'farol';
      const foot = house ? this.toScreen({ x: d.col + 1, y: d.row + 1 }) : { x, y: y + TILE_H / 2 };
      if (hasTexture(this, d.kind)) {
        this.decor.push({ obj: sprite(this, d.kind, foot.x, foot.y).setFlipX(!!d.flip).setDepth(depth), x, y, tall });
        return;
      }
      const g = this.add.graphics().setDepth(depth);
      if (d.kind === 'farol') drawLamp(g, x, y);
      else if (d.kind === 'bombonera') drawStadium(g, x, y);
      else drawHouse(g, x, foot.y, i * 3 + Math.floor(d.col));
      this.decor.push({ obj: g, x, y, tall });
    });
  }

  private buildHud() {
    const w = this.scale.width;
    const h = this.scale.height;
    const D = DEPTH.hud;
    this.add.rectangle(0, 0, w, 64, 0x000000, 0.55).setOrigin(0).setScrollFactor(0).setDepth(D);
    this.hud = this.add.text(16, 10, '', { fontFamily: FONT, fontSize: '16px', color: COLORS.text }).setScrollFactor(0).setDepth(D + 1);
    this.hpBar = this.add.graphics().setScrollFactor(0).setDepth(D + 1);
    this.add
      .text(w - 64, 12, '1-4 acciones · S música · D debug · F x2 · P pausa · R reiniciar · Esc mapa', { fontFamily: FONT, fontSize: '13px', color: COLORS.muted })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(D + 1);
    muteButton(this, w - 32, 32);
    this.forkHint = this.add
      .text(w / 2, 80, '', { fontFamily: FONT, fontSize: '16px', color: COLORS.gold, backgroundColor: '#000000aa', padding: { x: 10, y: 6 } })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(D + 1);

    const bw = 250;
    const gap = 14;
    const total = this.sim.deck.length * bw + (this.sim.deck.length - 1) * gap;
    this.sim.deck.forEach((id, i) => {
      const a = this.sim.balance.actions[id];
      const x = (w - total) / 2 + i * (bw + gap);
      const y = h - 84;
      const box = this.add.rectangle(x, y, bw, 70, 0x2b303b).setOrigin(0).setStrokeStyle(2, 0x4a5262).setScrollFactor(0).setDepth(D);
      const icon = `accion_${id}`;
      const withIcon = hasTexture(this, icon);
      if (withIcon) this.add.image(x + 34, y + 35, icon).setDisplaySize(52, 52).setScrollFactor(0).setDepth(D + 1);
      const cd = this.add.rectangle(x, y, bw, 70, 0x000000, 0.6).setOrigin(0).setScrollFactor(0).setDepth(D + 2);
      const label = this.add
        .text(x + (withIcon ? 68 : 12), y + 10, `[${i + 1}] ${a.name}\n$${a.cost} · recarga ${(a.cooldownMs / 1000).toFixed(1)}s`, {
          fontFamily: FONT,
          fontSize: '14px',
          color: COLORS.text,
          wordWrap: { width: bw - (withIcon ? 76 : 20) },
        })
        .setScrollFactor(0)
        .setDepth(D + 3);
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
    kb.on('keydown-ESC', () => this.scene.start('map'));
    kb.on('keydown-N', () => {
      if (this.ended && this.levelIndex + 1 < levels.length && isLevelUnlocked(getProgress(this), this.levelIndex + 1)) {
        this.registry.set('mapSelected', this.levelIndex + 1);
        this.scene.start('game', { levelIndex: this.levelIndex + 1, deck: this.sim.deck });
      }
    });
  }

  private fire(id: string) {
    if (this.paused) return;
    const r = useAction(this.sim, id);
    const msg = { cooldown: 'En recarga', no_coins: 'No te alcanza la plata', not_in_deck: '', finished: '', ok: '' }[r];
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
        if (this.busSprite) this.tweens.add({ targets: this.busSprite, angle: { from: -2, to: 2 }, duration: 60, yoyo: true });
      } else if (e.kind === 'defenderRevealed') {
        this.floatText(s.defenders[e.target].pos, '¡!', COLORS.bad, 22);
      } else if (e.kind === 'defenderKilled') {
        this.floatText(s.defenders[e.target].pos, `+$${e.reward}`, COLORS.gold);
      } else if (e.kind === 'actionUsed') {
        playActionFx(e.action, {
          scene: this,
          bus: this.toScreen(s.bus.pos),
          targets: e.targets.map((id) => this.toScreen(s.defenders[id].pos)),
          delayMs: e.delayMs / this.speed,
        });
      }
    }
  }

  private floatText(p: Point, text: string, color: string, size = 16) {
    const sp = this.toScreen(p);
    const t = this.add
      .text(sp.x, sp.y - 50, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold', stroke: '#000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(DEPTH.floating);
    this.tweens.add({ targets: t, y: sp.y - 100, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  private render() {
    const s = this.sim;
    const g = this.overlay;
    g.clear();
    const now = this.time.now;

    const busScreen = this.toScreen(s.bus.pos);
    this.bus.setPosition(busScreen.x, busScreen.y + Math.sin(now / 90) * 1.2).setDepth(DEPTH.world + busScreen.y);
    if (this.busSprite) this.orientBus();

    const range = (p: Point, tiles: number, color: number, alpha: number) => {
      const sp = this.toScreen(p);
      g.lineStyle(2, color, alpha).strokeEllipse(sp.x, sp.y, 2 * tiles * ISO_RADIUS_X, 2 * tiles * ISO_RADIUS_Y);
    };

    if (this.hoverAction) {
      range(s.bus.pos, s.balance.actions[this.hoverAction].radiusTiles, 0x69f0ae, 0.9);
      for (const t of actionTargets(s, this.hoverAction)) {
        const sp = this.toScreen(t.defender.pos);
        g.lineStyle(3, 0x69f0ae, 1).strokeEllipse(sp.x, sp.y, 44, 22);
      }
    }
    if (this.debug) range(s.bus.pos, s.balance.bus.basicAttack.rangeTiles, 0xffffff, 0.5);

    for (const d of s.defenders) {
      const look = DEFENDER_LOOK[d.type];
      const sp = this.toScreen(d.pos);
      const label = this.labels[d.id];
      const spr = this.defenderSprites[d.id];
      if (!d.revealed) {
        label.setVisible(false);
        spr?.setVisible(false);
        continue;
      }
      // Pop-in: grow from small to full size, with a little overshoot, over 300 ms.
      const pop = Math.min(1, (s.timeMs - d.revealedAtMs) / 300);
      const scale = (0.3 + 0.7 * pop) * (pop < 1 ? 1 + 0.25 * Math.sin(pop * Math.PI) : 1);
      if (!d.alive) {
        label.setVisible(false);
        if (spr) spr.setVisible(true).setAlpha(0.35).setAngle(80).setTint(0x777777).setPosition(sp.x, sp.y).setDepth(DEPTH.world + sp.y - 5);
        else {
          g.lineStyle(3, 0x555b66, 1);
          g.lineBetween(sp.x - 6, sp.y - 6, sp.x + 6, sp.y + 6).lineBetween(sp.x - 6, sp.y + 6, sp.x + 6, sp.y - 6);
        }
        continue;
      }
      const stunned = d.stunnedLeft > 0;
      let top: number;
      if (spr) {
        if (spr.getData('base') === undefined) spr.setData('base', spr.scaleX);
        const base = spr.getData('base') as number;
        const bob = stunned ? 0 : Math.abs(Math.sin(now / 160 + d.id)) * 3;
        spr
          .setVisible(true)
          .setScale(base * scale)
          .setPosition(sp.x, sp.y - bob)
          .setFlipX(busScreen.x < sp.x)
          .setDepth(DEPTH.world + sp.y);
        if (stunned) spr.setTint(0x9effd4);
        else spr.clearTint();
        top = sp.y - spr.displayHeight;
        label.setVisible(stunned).setText('zz').setPosition(sp.x, top - 4);
      } else {
        const radius = look.radius * scale;
        const cy = sp.y - radius;
        g.fillStyle(0x000000, 0.3).fillEllipse(sp.x, sp.y, radius * 2.2, radius);
        g.fillStyle(look.color, 1).fillCircle(sp.x, cy, radius);
        g.lineStyle(2, stunned ? 0x69f0ae : 0xffd54f, 1).strokeCircle(sp.x, cy, radius);
        label.setVisible(true).setText(stunned ? 'zz' : look.label).setPosition(sp.x, cy);
        top = cy - radius;
      }
      const bw = 30;
      g.fillStyle(0x000000, 0.7).fillRect(sp.x - bw / 2, top - 10, bw, 5);
      g.fillStyle(0x66bb6a, 1).fillRect(sp.x - bw / 2, top - 10, (bw * d.hp) / d.maxHp, 5);
      if (this.debug) {
        range(d.pos, s.balance.defenders[d.type].rangeTiles, look.color, 0.6);
        range(d.home, s.balance.defenders[d.type].leashTiles, 0xffffff, 0.25);
      }
    }

    for (const f of this.flashes) {
      const a = this.toScreen(f.from);
      const b = this.toScreen(f.to);
      g.lineStyle(3, f.color, Math.min(1, f.ttl / 120)).lineBetween(a.x, a.y - 18, b.x, b.y - 18);
    }

    this.fadeOccluders(busScreen);
    this.renderForkArrows();
    this.renderHud();
  }

  /** Make buildings see-through when they stand in front of the bus or a visible defender. */
  private fadeOccluders(busScreen: Point) {
    const actors = [busScreen, ...this.sim.defenders.filter((d) => d.revealed && d.alive).map((d) => this.toScreen(d.pos))];
    for (const d of this.decor) {
      if (!d.tall) continue;
      const hides = actors.some((a) => d.y > a.y && d.y - a.y < 170 && Math.abs(d.x - a.x) < 85);
      d.obj.setAlpha(hides ? 0.35 : 1);
    }
  }

  /** Pick the bus sprite for the direction of the current street segment. */
  private orientBus() {
    const a = nodePoint(this.level, this.sim.bus.from);
    const b = nodePoint(this.level, this.sim.bus.to);
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    // +col goes down-right on screen, +row down-left, -row up-right, -col up-left.
    const [key, flip] = dx > 0 ? ['bondi_se', false] : dy > 0 ? ['bondi_se', true] : dy < 0 ? ['bondi_ne', false] : ['bondi_ne', true];
    const spr = this.busSprite!;
    const team = this.busKeys[key as 'bondi_se' | 'bondi_ne'];
    if (hasTexture(this, key as string) && spr.texture.key !== team) this.setBusTexture(team);
    spr.setFlipX(flip as boolean);
  }

  /** Swap the bus texture keeping its on-screen height: the team textures are smaller than the PNGs. */
  private setBusTexture(key: string) {
    const spr = this.busSprite!;
    spr.setTexture(key);
    spr.setScale(this.busDisplay / spr.frame.height);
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
          const arrow = this.add.triangle(head.x, head.y, 0, -14, 28, 0, 0, 14, 0xffffff).setDepth(DEPTH.arrows).setRotation(ang).setStrokeStyle(2, 0x000000);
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
    const inSight = s.defenders.filter((d) => d.revealed && d.alive).length;
    this.hud.setText(
      `${this.level.name}     Bolsillo $${s.coins}     ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}     ` +
        `derribados ${s.kills} · a la vista ${inSight}${flags ? '     ' + flags : ''}`,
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

  /** Victory: confetti in the team colors and a pop-up with an iconic quote. */
  private celebrate(w: number, h: number) {
    if (!this.textures.exists('confeti')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff, 1).fillRect(0, 0, 10, 5);
      g.generateTexture('confeti', 10, 5);
      g.destroy();
    }
    const config = {
      speedY: { min: 120, max: 320 },
      speedX: { min: -90, max: 90 },
      rotate: { start: 0, end: 540 },
      gravityY: 120,
      lifespan: 4200,
      scale: { min: 0.8, max: 1.6 },
      tint: [...getTeam(this).colores.map((c) => parseInt(c.slice(1), 16)), 0xffd54f, parseInt(getTeam(this).colores[0].slice(1), 16), 0xffffff],
    };
    const rain = this.add
      .particles(0, -10, 'confeti', { ...config, x: { min: 0, max: w }, quantity: 3, frequency: 30 })
      .setScrollFactor(0)
      .setDepth(DEPTH.modal + 10);
    this.time.delayedCall(2800, () => rain.stop());
    for (const x of [w * 0.2, w * 0.8]) {
      this.add
        .particles(x, h * 0.75, 'confeti', { ...config, speedY: { min: -520, max: -300 }, speedX: { min: -160, max: 160 }, emitting: false })
        .setScrollFactor(0)
        .setDepth(DEPTH.modal + 10)
        .explode(60);
    }

    const frase = pickFrase(Math.random());
    const card = this.add.container(w / 2, h / 2 - 115).setScrollFactor(0).setDepth(DEPTH.modal + 5);
    const body = this.add
      .text(0, -10, `“${frase.texto}”`, { fontFamily: FONT, fontSize: '28px', color: '#1a1a1a', fontStyle: 'bold italic', align: 'center', wordWrap: { width: 640 } })
      .setOrigin(0.5);
    const author = this.add.text(0, body.height / 2 + 6, `— ${frase.autor}`, { fontFamily: FONT, fontSize: '16px', color: '#5d4037' }).setOrigin(0.5, 0);
    const bg = this.add
      .rectangle(0, 8, Math.max(body.width, author.width) + 60, body.height + author.height + 40, 0xffd54f)
      .setStrokeStyle(4, 0xffffff)
      .setAngle(-2);
    card.add([bg, body, author]);
    card.setScale(0);
    this.tweens.add({ targets: card, scale: 1, duration: 450, delay: 150, ease: 'Back.easeOut' });
  }

  private showEnd() {
    this.ended = true;
    const w = this.scale.width;
    const h = this.scale.height;
    const s = this.sim;
    const D = DEPTH.modal;
    const win = s.outcome === 'victory';
    const { progress, payout } = applyRunResult(getProgress(this), this.levelIndex, s.outcome, s.earned);
    setProgress(this, progress);
    this.add.rectangle(0, 0, w, h, 0x000000, 0.7).setOrigin(0).setScrollFactor(0).setDepth(D);
    const text = (y: number, str: string, size: number, color: string, bold = false) =>
      this.add
        .text(w / 2, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(D + 1);
    const top = win ? h / 2 - 190 : h / 2 - 90;
    text(top, win ? '¡Llegaste!' : 'Te bajaron del bondi.', 44, win ? COLORS.good : COLORS.bad, true);
    if (win) this.celebrate(w, h);
    text(h / 2 - 30, `Vida ${Math.round(s.bus.hp)}/${s.bus.maxHp} · derribados ${s.kills} · ${Math.round(s.timeMs / 1000)} s`, 18, COLORS.text);
    const cur = progression.currency;
    text(
      h / 2 + 4,
      `Cobraste ${money(cur.symbol, payout.pesos)}` +
        (payout.firstClear ? ` (incluye ${money(cur.symbol, progression.payout.firstClearBonus[this.levelIndex])} por la primera victoria)` : '') +
        (win ? '' : ' · perdiendo se cobra la mitad') +
        `  ·  Total: ${money(cur.symbol, progress.pesos)}`,
      18,
      COLORS.gold,
    );
    const options: Array<[string, () => void]> = [['Reintentar (R)', () => this.scene.restart({ levelIndex: this.levelIndex, deck: s.deck })]];
    if (this.levelIndex + 1 < levels.length && isLevelUnlocked(progress, this.levelIndex + 1)) {
      options.push([
        'Siguiente nivel (N)',
        () => {
          this.registry.set('mapSelected', this.levelIndex + 1);
          this.scene.start('game', { levelIndex: this.levelIndex + 1, deck: s.deck });
        },
      ]);
    }
    options.push(['Mapa del barrio (Esc)', () => this.scene.start('map')]);
    options.forEach(([label, cb], i) => {
      const x = w / 2 + (i - (options.length - 1) / 2) * 260;
      const btn = this.add.rectangle(x, h / 2 + 70, 240, 50, 0x2b303b).setStrokeStyle(2, 0xffffff).setScrollFactor(0).setDepth(D + 1);
      this.add.text(x, h / 2 + 70, label, { fontFamily: FONT, fontSize: '16px', color: COLORS.text }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 2);
      btn.setInteractive({ useHandCursor: true }).on('pointerdown', cb);
    });
  }
}
