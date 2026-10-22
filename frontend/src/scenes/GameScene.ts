import Phaser from 'phaser';
import { greedyTurn } from '../game/autoplay';
import { balance } from '../game/balance';
import { cellKey, decorations, GROUND_MARGIN, neighborhood } from '../game/decor';
import { gridToScreen, TILE_H, TILE_W } from '../game/iso';
import { levels, nodePoint, outgoing, type LevelDef, type Point } from '../game/levels';
import { applyRunResult, applyUpgrades, isLevelUnlocked, progression } from '../game/progression';
import { actionTargets, chooseBranch, createSim, drainEvents, isLampPowered, nextFork, rewindBus, step, useAction, type SimState } from '../game/sim';
import { ANIMATED_DEFENDERS, defeatAlpha, unitFrame, unitTextureKey, vehicleFrame } from '../game/unitVisual';
import { pickFrase } from '../game/frases';
import { clickFan, fanConfig, fanPosition, mobileConfig, rollQteSchedule, type FanQte } from '../game/fanQte';
import { passiveFx } from './passiveFx';
import { passiveSelector } from './passiveSelector';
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

interface MobileQte {
  root: Phaser.GameObjects.Container;
  ink: Phaser.GameObjects.Graphics;
  van: Phaser.GameObjects.Container;
  route: Point[];
  startedAt: number;
  lastCheckpoint: number;
  drawing: boolean;
  lastPoint: Point | null;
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
  private decor: Array<{ obj: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics; kind: string; grid: Point; x: number; y: number; tall: boolean; glow?: Phaser.GameObjects.Ellipse }> = [];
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
  private passiveTick!: ReturnType<typeof passiveFx>;
  private ended = false;
  private activeQte: 'fan' | 'mobile' | null = null;
  private fanRoot: Phaser.GameObjects.Container | null = null;
  private fan: FanQte | null = null;
  private fanStartedAt = 0;
  private exitHint!: Phaser.GameObjects.Container;
  private mobileQte: MobileQte | null = null;
  private qteSchedule = rollQteSchedule();
  private qteFreezeUntil = 0;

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
    this.speed = 1;
    this.time.timeScale = 1;
    this.tweens.timeScale = 1;
    this.ended = false;
    this.activeQte = null;
    this.fanRoot = null;
    this.fan = null;
    this.mobileQte = null;
    this.qteSchedule = rollQteSchedule();
    this.qteFreezeUntil = 0;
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
      const type = this.sim.defenders[i].type;
      const look = DEFENDER_LOOK[type];
      const p = this.toScreen({ x: d.col, y: d.row });
      const wanted = unitTextureKey(type, this.sim.defenders[i].variant);
      const key = hasTexture(this, wanted) ? wanted : type;
      this.defenderSprites[i] = hasTexture(this, key) ? sprite(this, key, p.x, p.y).setVisible(false) : null;
      if (type === 'balconero') this.drawBalconyHome(p);
      this.labels[i] = this.add
        .text(p.x, p.y - look.radius, look.label, { fontFamily: FONT, fontSize: '11px', color: '#fff', fontStyle: 'bold' })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay + 1)
        .setVisible(false);
    });

    this.bus = this.add.container(0, 0);
    const colores = getTeam(this).colores;
    for (const direction of ['bondi_se', 'bondi_ne'] as const) {
      const source = hasTexture(this, `${direction}_anim`) ? `${direction}_anim` : direction;
      this.busKeys[direction] = teamTexture(this, source, colores, source.endsWith('_anim') ? 2 : 6) ?? source;
    }
    if (hasTexture(this, 'bondi_se')) {
      this.busSprite = sprite(this, hasTexture(this, 'bondi_se_anim') ? 'bondi_se_anim' : 'bondi_se', 0, 6);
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
    this.input.on('pointerdown', this.qtePointerDown, this);
    this.input.on('pointermove', this.qtePointerMove, this);
    this.input.on('pointerup', this.qtePointerUp, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearQte();
      this.input.off('pointerdown', this.qtePointerDown, this);
      this.input.off('pointermove', this.qtePointerMove, this);
      this.input.off('pointerup', this.qtePointerUp, this);
      this.input.keyboard?.removeAllListeners();
    });
    const params = new URLSearchParams(location.search);
    if (import.meta.env.DEV && params.get('qte') === 'fan') this.time.delayedCall(500, () => { this.qteSchedule = this.qteSchedule.filter((q) => q.kind !== 'fan'); this.startFanQte(); });
    this.render();
    if (import.meta.env.DEV && params.has('preview')) {
      const balcony = this.sim.defenders.find((d) => d.type === 'balconero');
      const point = params.get('preview') === 'balcony' && balcony ? balcony.home : nodePoint(this.level, this.level.exit);
      if (params.get('preview') === 'balcony' && balcony) { balcony.revealed = true; balcony.revealedAtMs = -1000; }
      const p = this.toScreen(point);
      this.cameras.main.stopFollow().centerOn(p.x, p.y - 55);
      this.paused = true;
      this.render();
    }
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
        const cell = neighborhood(this.level).cells.get(cellKey(c, r));
        const street = cell?.kind === 'road' || cell?.kind === 'lane';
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
    const finish = this.add.graphics().setPosition(exit.x, exit.y).setDepth(DEPTH.arrows - 1);
    finish.lineStyle(5, 0xffdf75, 0.9).strokeEllipse(0, 0, 110, 56);
    finish.fillStyle(0x122235).fillRect(-51, -132, 5, 132).fillRect(47, -85, 5, 110);
    // A chequered banner at the exact terminal node; drawn above scenery.
    for (let row = 0; row < 3; row++) for (let col = 0; col < 8; col++) {
      finish.fillStyle((row + col) % 2 ? 0x172338 : 0xfff4cb).fillRect(-46 + col * 12, -130 + row * 12 + col * 5, 12, 12);
    }
    this.tweens.add({ targets: finish, alpha: 0.72, duration: 650, yoyo: true, repeat: -1 });
  }

  /** The old balcony-only sprite needs a fixed facade underneath it, not a walking leash. */
  private drawBalconyHome(p: Point) {
    if (hasTexture(this, 'casa_balcon')) {
      const house = sprite(this, 'casa_balcon', p.x + 10, p.y + 12).setDisplaySize(96, 144).setDepth(DEPTH.world + p.y - 1);
      this.decor.push({ obj: house, kind: 'casa_balcon', grid: { x: 0, y: 0 }, x: p.x + 10, y: p.y, tall: true });
      return;
    }
    const g = this.add.graphics().setPosition(p.x, p.y).setDepth(DEPTH.world + p.y - 1);
    g.fillStyle(0x1b5665).fillRect(-25, -114, 50, 116);
    g.fillStyle(0x267d8c).fillRect(-25, -114, 28, 116);
    g.lineStyle(2, 0x153943).strokeRect(-25, -114, 50, 116);
    for (let y = -106; y < -8; y += 9) g.lineStyle(1, 0x8bc3bb, 0.4).lineBetween(-24, y, 24, y);
    g.fillStyle(0x172a3e).fillRect(-17, -103, 28, 48).fillRect(-10, -35, 21, 37);
    g.fillStyle(0xe4bb69).fillRect(-20, -58, 43, 5).fillRect(-29, -120, 58, 6);
  }

  /** Scale each asset to its explicit occupied cells; mirroring swaps the axes of rectangular lots. */
  private drawDecor() {
    decorations(this.level).forEach((d, i) => {
      const { x, y } = this.toScreen({ x: d.col, y: d.row });
      const depth = DEPTH.world + y;
      const tall = d.tall;
      const foot = { x, y: y + (d.cols + d.rows) * TILE_H / 4 };
      if (foot.x < -300 || foot.y < -200 || foot.x > this.cameras.main.getBounds().width + 300 || foot.y > this.cameras.main.getBounds().height + 300) return;
      if (hasTexture(this, d.kind)) {
        const obj = sprite(this, d.kind, foot.x, foot.y).setFlipX(d.flip).setDepth(depth);
        if (d.kind !== 'farol') obj.setScale((d.cols + d.rows) * TILE_W / 2 / (obj.width * 0.94));
        const glow = d.kind === 'farol' ? this.add.ellipse(foot.x, foot.y - obj.displayHeight * 0.72, 24, 12, 0xffd878, 0.24).setDepth(depth + 1) : undefined;
        this.decor.push({ obj, kind: d.kind, grid: { x: d.col, y: d.row }, x, y, tall, glow });
        return;
      }
      const g = this.add.graphics().setDepth(depth);
      if (d.kind === 'farol') drawLamp(g, x, y);
      else if (d.kind === 'bombonera') drawStadium(g, x, y);
      else drawHouse(g, x, foot.y, i * 3 + Math.floor(d.col));
      this.decor.push({ obj: g, kind: d.kind, grid: { x: d.col, y: d.row }, x, y, tall });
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
    this.passiveTick = passiveFx(this);
    passiveSelector(this, 16, 90, D + 4, () => this.sim.bus.passive, (mode) => { if (!this.paused && !this.ended) this.sim.bus.passive = mode; });
    this.exitHint = this.add.container(0, 0).setScrollFactor(0).setDepth(D + 3);
    const flag = this.add.graphics();
    flag.fillStyle(0x142137, 0.88).fillRoundedRect(-25, -30, 50, 60, 8);
    flag.lineStyle(3, 0xffdf75).lineBetween(-12, 19, -12, -19);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) flag.fillStyle((r + c) % 2 ? 0x172338 : 0xffffff).fillRect(-10 + c * 7, -19 + r * 8, 7, 8);
    this.exitHint.add(flag);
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
        this.scene.start(levels[this.levelIndex + 1].mode === 'boss' ? 'boss' : 'game', { levelIndex: this.levelIndex + 1, deck: this.sim.deck });
      }
    });
  }

  private fire(id: string) {
    if (this.paused) return;
    const r = useAction(this.sim, id);
    const msg = { cooldown: 'En recarga', no_coins: 'No te alcanza la plata', blocked: 'El cordón no deja entrar refuerzos', not_in_deck: '', finished: '', ok: '' }[r];
    if (msg) this.floatText(this.sim.bus.pos, msg, COLORS.bad);
  }

  update(_time: number, delta: number) {
    this.tweens.timeScale = this.paused ? 0 : this.speed;
    this.time.timeScale = this.paused ? 0 : this.speed;
    if (!this.paused && !this.ended && this.time.now >= this.qteFreezeUntil) {
      if (this.registry.get('demo')) greedyTurn(this.sim);
      step(this.sim, Math.min(delta, MAX_FRAME_MS) * this.speed);
      const bp = this.toScreen(this.sim.bus.pos);
      this.passiveTick(this.sim.bus.passive, bp.x, bp.y, DEPTH.floating, delta * this.speed, this.sim.bus.hp < this.sim.bus.maxHp);
    }
    this.consumeEvents();
    this.flashes = this.flashes.filter((f) => (f.ttl -= delta) > 0);
    this.maybeStartQte();
    this.updateQte();
    this.render();
    if (this.sim.outcome !== 'playing' && !this.ended) this.showEnd();
  }

  private consumeEvents() {
    const s = this.sim;
    for (const e of drainEvents(s)) {
      if (e.kind === 'busShot') {
        this.flashes.push({ from: s.bus.pos, to: s.defenders[e.target].pos, color: 0xffffff, ttl: 120 });
      } else if (e.kind === 'defenderShot') {
        const source = s.defenders[e.source];
        const color = source.type === 'balconero' ? 0xce93d8 : 0x64b5f6;
        if (source.type === 'balconero') this.throwPot(source.pos, s.bus.pos);
        else if (source.type === 'barra') this.throwStone(source.pos, s.bus.pos);
        else this.flashes.push({ from: source.pos, to: s.bus.pos, color, ttl: 120 });
        if (this.busSprite) this.tweens.add({ targets: this.busSprite, angle: { from: -2, to: 2 }, duration: 60, yoyo: true });
      } else if (e.kind === 'defenderRevealed') {
        this.floatText(s.defenders[e.target].pos, '¡!', COLORS.bad, 22);
      } else if (e.kind === 'defenderKilled') {
        this.floatText(s.defenders[e.target].pos, `+$${e.reward}`, COLORS.gold);
      } else if (e.kind === 'trapitoTheft') {
        this.floatText(s.defenders[e.source].pos, e.coins > 0 ? `−$${e.coins}` : 'Se fue sin cambio', COLORS.bad);
      } else if (e.kind === 'actionUsed') {
        playActionFx(e.action, {
          scene: this,
          bus: this.toScreen(s.bus.pos),
          targets: e.targets.map((id) => this.toScreen(s.defenders[id].pos)),
          targetArt: e.targets.map((id) => {
            const defender = s.defenders[id];
            return {
              point: { ...this.toScreen(defender.pos), y: this.toScreen(defender.pos).y - (defender.type === 'balconero' ? 41 : 0) },
              key: unitTextureKey(defender.type, defender.variant),
              frame: unitFrame(defender, s.timeMs),
            };
          }),
          delayMs: e.delayMs,
          effectMs: s.balance.actions[e.action].power,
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

  /** The two intervention events are intentionally scene-owned: the simulation stays deterministic. */
  private maybeStartQte() {
    if (this.activeQte || this.paused || this.ended) return;
    const next = this.qteSchedule[0];
    if (!next || this.sim.timeMs < next.atMs) return;
    this.qteSchedule.shift();
    if (next.kind === 'fan') this.startFanQte();
    else this.startMobileQte();
  }

  private startFanQte() {
    this.activeQte = 'fan';
    this.fan = { elapsedMs: 0, hits: 0 };
    this.fanStartedAt = this.sim.timeMs;
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.modal + 12);
    const halo = this.add.circle(0, 0, fanConfig.hitRadius, 0x16233a, 0.4).setStrokeStyle(3, 0xffdf75, 0.9).setName('halo');
    const actor = hasTexture(this, 'gordo_ventilador') ? this.add.image(0, 0, 'gordo_ventilador', 0).setDisplaySize(142, 142).setName('actor') : this.add.image(0, 0, 'accion_refuerzos').setDisplaySize(110, 110);
    const warning = this.add.text(0, -98, '¡GORDO VENTILADOR!\nCLICKEALO PARA EMPUJARLO', { fontFamily: FONT, fontSize: '13px', color: '#fff6c3', align: 'center', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const counter = this.add.text(0, 91, `0 / ${fanConfig.hitsRequired}`, { fontFamily: FONT, fontSize: '20px', color: '#ffdf75', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setName('counter');
    c.add([halo, actor, warning, counter]);
    this.fanRoot = c;
    this.updateQte();
  }

  private finishFanQte(saved: boolean) {
    if (this.activeQte !== 'fan') return;
    this.fanRoot?.destroy();
    this.fanRoot = null;
    this.fan = null;
    this.activeQte = null;
    if (saved) {
      this.showQtePip('fan');
      return;
    }
    rewindBus(this.sim, 2);
    this.floatText(this.sim.bus.pos, '¡El ventilador lo empujó 2 cuadras!', COLORS.bad, 18);
  }

  private startMobileQte() {
    this.activeQte = 'mobile';
    const w = this.scale.width, h = this.scale.height;
    const root = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.modal + 10);
    const panel = this.add.rectangle(w / 2, h - 128, 740, 150, 0x111c31, 0.94).setStrokeStyle(3, 0xffdb75);
    const title = this.add.text(w / 2, h - 192, 'MÓVIL DEL CANAL · MANTENÉ EL CLICK Y COPIÁ EL TRAZO', { fontFamily: FONT, fontSize: '13px', color: '#ffffff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    const route = [{ x: w / 2 - 320, y: h - 110 }, { x: w / 2 - 175, y: h - 151 }, { x: w / 2 - 25, y: h - 95 }, { x: w / 2 + 125, y: h - 148 }, { x: w / 2 + 305, y: h - 110 }];
    const guide = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.modal + 11);
    guide.lineStyle(3, 0xffdb75, 0.9);
    for (let i = 1; i < route.length; i++) guide.lineBetween(route[i - 1].x, route[i - 1].y, route[i].x, route[i].y);
    route.forEach((p) => guide.fillStyle(0xffdb75, 1).fillCircle(p.x, p.y, 5));
    const ink = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.modal + 12);
    const van = this.add.container(route[0].x, route[0].y).setDepth(DEPTH.modal + 13).setScrollFactor(0);
    van.add([this.add.rectangle(0, 0, 54, 27, 0xf6f2df).setStrokeStyle(3, 0x22354a), this.add.rectangle(14, -12, 20, 13, 0x8cc4e3).setStrokeStyle(2, 0x22354a), this.add.text(-16, -3, 'TV', { fontFamily: FONT, fontSize: '10px', color: '#d84343' })]);
    root.add([panel, title, guide, ink, van]);
    this.mobileQte = { root, ink, van, route, startedAt: this.time.now, lastCheckpoint: -1, drawing: false, lastPoint: null };
  }

  private qtePointerDown(pointer: Phaser.Input.Pointer) {
    if (this.paused || this.ended) return;
    if (this.activeQte === 'fan' && this.fan && this.fanRoot) {
      if (clickFan(this.fan, pointer, this.fanRoot)) {
        const counter = this.fanRoot.getByName('counter') as Phaser.GameObjects.Text;
        counter.setText(`${this.fan.hits} / ${fanConfig.hitsRequired}`).setColor('#a8ffb7');
        const halo = this.fanRoot.getByName('halo') as Phaser.GameObjects.Arc;
        halo.setFillStyle(0x6bffb0, 0.55);
        this.tweens.add({ targets: halo, fillAlpha: 0.12, duration: 200 });
        if (this.fan.hits >= fanConfig.hitsRequired) this.finishFanQte(true);
      }
      return;
    }
    if (this.activeQte !== 'mobile' || !this.mobileQte) return;
    this.mobileQte.drawing = true;
    this.mobileQte.lastPoint = { x: pointer.x, y: pointer.y };
    this.qtePointerMove(pointer);
  }

  private qtePointerMove(pointer: Phaser.Input.Pointer) {
    const qte = this.mobileQte;
    if (this.activeQte !== 'mobile' || !qte || !qte.drawing) return;
    const current = { x: pointer.x, y: pointer.y };
    if (qte.lastPoint) qte.ink.lineStyle(4, 0x6debf2, 1).lineBetween(qte.lastPoint.x, qte.lastPoint.y, current.x, current.y);
    qte.lastPoint = current;
    const next = qte.route[qte.lastCheckpoint + 1];
    if (next && Math.hypot(current.x - next.x, current.y - next.y) < 36) qte.lastCheckpoint++;
    if (qte.lastCheckpoint === qte.route.length - 1) this.finishMobileQte(true);
  }

  private qtePointerUp() {
    if (this.mobileQte) this.mobileQte.drawing = false;
  }

  private finishMobileQte(saved: boolean) {
    if (this.activeQte !== 'mobile') return;
    this.mobileQte?.root.destroy();
    this.mobileQte = null;
    this.activeQte = null;
    if (saved) {
      this.showQtePip('mobile');
      return;
    }
    this.sim.cardTax = Math.max(this.sim.cardTax, 12);
    this.qteFreezeUntil = this.time.now + 3000;
    this.floatText(this.sim.bus.pos, 'Móvil del canal: demora + peaje por carta', COLORS.bad, 16);
  }

  private updateQte() {
    if (this.activeQte === 'fan' && this.fanRoot && this.fan) {
      this.fan.elapsedMs = this.sim.timeMs - this.fanStartedAt;
      const cam = this.cameras.main;
      const p = this.toScreen(this.sim.bus.pos);
      const center = fanPosition(this.fan, { x: p.x - cam.scrollX, y: p.y - cam.scrollY }, this.scale);
      this.fanRoot.setPosition(center.x, center.y);
      const actor = this.fanRoot.getByName('actor') as Phaser.GameObjects.Image | null;
      actor?.setFrame(Math.floor(this.fan.elapsedMs / fanConfig.frameMs) % 4);
      if (this.fan.elapsedMs >= fanConfig.durationMs) this.finishFanQte(false);
    }
    const qte = this.mobileQte;
    if (!qte) return;
    const t = Math.min(1, (this.time.now - qte.startedAt) / mobileConfig.durationMs);
    const scaled = t * (qte.route.length - 1);
    const index = Math.min(qte.route.length - 2, Math.floor(scaled));
    const local = scaled - index;
    const a = qte.route[index], b = qte.route[index + 1];
    qte.van.setPosition(Phaser.Math.Linear(a.x, b.x, local), Phaser.Math.Linear(a.y, b.y, local));
    if (t >= 1) this.finishMobileQte(false);
  }

  private clearQte() {
    this.fanRoot?.destroy();
    this.mobileQte?.root.destroy();
    this.fanRoot = null;
    this.fan = null;
    this.mobileQte = null;
    this.activeQte = null;
  }

  private showQtePip(kind: 'fan' | 'mobile') {
    const w = this.scale.width;
    const pip = this.add.container(w - 152, 112).setScrollFactor(0).setDepth(DEPTH.modal + 20);
    const frame = this.add.rectangle(0, 0, 260, 150, 0x1e3153, 0.96).setStrokeStyle(4, 0xffdb75);
    const caption = this.add.text(0, 57, kind === 'fan' ? '¡VOLÓ DEL MAPA!' : 'EL NOTERO FUE ABDUCIDO', { fontFamily: FONT, fontSize: '10px', color: '#fff4be', align: 'center' }).setOrigin(0.5);
    pip.add([frame, caption]);
    if (kind === 'fan') {
      const fan = this.add.container(-65, 8);
      fan.add(this.add.image(0, 0, hasTexture(this, 'gordo_ventilador') ? 'gordo_ventilador' : 'accion_refuerzos', 0).setDisplaySize(90, 90));
      pip.add(fan);
      this.tweens.add({ targets: fan, x: 165, y: -54, angle: 720, duration: 1600, ease: 'Cubic.easeOut' });
    } else {
      const reporter = this.add.container(66, 2);
      reporter.add([this.add.rectangle(0, 0, 24, 42, 0x394b70), this.add.circle(0, -31, 11, 0xf0bc86), this.add.rectangle(18, 8, 5, 20, 0xd8d8d8)]);
      const horde = this.add.text(-110, 10, '● ● ● ● ●', { fontFamily: FONT, fontSize: '26px', color: '#e53935' }).setOrigin(0.5);
      pip.add([horde, reporter]);
      this.tweens.add({ targets: horde, x: 38, duration: 900, ease: 'Stepped' });
      this.tweens.add({ targets: reporter, y: -85, alpha: 0, delay: 850, duration: 700, ease: 'Cubic.easeIn' });
    }
    this.time.delayedCall(3300, () => pip.destroy());
  }

  private render() {
    const s = this.sim;
    const g = this.overlay;
    g.clear();
    const now = s.timeMs;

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
      if (d.type === 'balconero') sp.y -= 41;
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
        if (spr) {
          const animated = ANIMATED_DEFENDERS.includes(d.type) && spr.texture.frameTotal > 2;
          if (animated) spr.setFrame(4).setAngle(0).clearTint();
          else spr.setAngle(d.type === 'balconero' ? 0 : 80).setTint(0x777777);
          spr.setVisible(defeatAlpha(d, now) > 0).setAlpha(defeatAlpha(d, now)).setPosition(sp.x, sp.y).setDepth(DEPTH.world + sp.y - 5);
        }
        else {
          g.lineStyle(3, 0x555b66, 1);
          g.lineBetween(sp.x - 6, sp.y - 6, sp.x + 6, sp.y + 6).lineBetween(sp.x - 6, sp.y + 6, sp.x + 6, sp.y - 6);
        }
        continue;
      }
      const stunned = d.stunnedLeft > 0;
      let top: number;
      if (spr) {
        if (spr.texture.frameTotal > 2) spr.setFrame(unitFrame(d, now));
        if (spr.getData('base') === undefined) spr.setData('base', spr.scaleX);
        const base = spr.getData('base') as number;
        const bob = stunned || !d.moving || d.type === 'balconero' ? 0 : Math.abs(Math.sin(now / 160 + d.id)) * 1.5;
        spr
          .setVisible(true)
          .setAlpha(1)
          .setScale(base * scale)
          .setPosition(sp.x, sp.y - bob)
          .setFlipX(d.type === 'balconero' ? false : busScreen.x < sp.x)
          .setDepth(DEPTH.world + sp.y + (d.type === 'balconero' ? 42 : 0));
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
    this.renderLamps();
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
    const [baseKey, flip] = dx > 0 ? ['bondi_se', false] : dy > 0 ? ['bondi_se', true] : dy < 0 ? ['bondi_ne', false] : ['bondi_ne', true];
    const key = this.busKeys[baseKey as 'bondi_se' | 'bondi_ne'];
    const spr = this.busSprite!;
    if (spr.texture.key !== key) this.setBusTexture(key);
    if (spr.texture.frameTotal > 2) spr.setFrame(vehicleFrame(this.sim.timeMs));
    spr.setFlipX(flip as boolean);
  }

  /** Preserve display size when switching between original and repainted strips. */
  private setBusTexture(key: string) {
    const spr = this.busSprite!;
    const animated = this.textures.get(key).frameTotal > 2;
    spr.setTexture(key, animated ? 0 : undefined);
    spr.setScale(this.busDisplay / spr.frame.height);
  }

  private renderLamps() {
    for (const d of this.decor) {
      if (d.kind !== 'farol') continue;
      const powered = isLampPowered(this.sim, d.grid);
      d.glow?.setVisible(powered);
      d.obj.setData('powered', powered);
      if (d.obj instanceof Phaser.GameObjects.Image) {
        if (powered) d.obj.clearTint();
        else d.obj.setTint(0x374657);
      }
    }
  }

  private throwStone(from: Point, to: Point) {
    const a = this.toScreen(from), b = this.toScreen(to);
    const stone = this.add.rectangle(a.x, a.y - 24, 5, 4, 0xaab2bd).setStrokeStyle(1, 0x303640).setDepth(DEPTH.floating);
    const phase = { t: 0 };
    this.tweens.add({ targets: phase, t: 1, duration: 240, onUpdate: () => stone.setPosition(a.x + (b.x - a.x) * phase.t, a.y - 24 + (b.y - a.y) * phase.t - Math.sin(phase.t * Math.PI) * 22), onComplete: () => stone.destroy() });
  }

  private throwPot(from: Point, to: Point) {
    const a = this.toScreen(from), b = this.toScreen(to);
    const pot = this.add.container(a.x, a.y - 95).setDepth(DEPTH.floating);
    pot.add([this.add.rectangle(0, 0, 9, 8, 0xb35c38).setStrokeStyle(1, 0x502f28), this.add.rectangle(0, -7, 4, 7, 0x53a24a), this.add.rectangle(2, -10, 6, 4, 0xed4d59)]);
    this.tweens.add({ targets: pot, x: b.x, y: b.y - 15, angle: 270, duration: 460, ease: 'Quad.easeIn', onComplete: () => pot.destroy() });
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
    const exit = this.toScreen(nodePoint(this.level, this.level.exit));
    const screenExit = { x: exit.x - this.cameras.main.scrollX, y: exit.y - this.cameras.main.scrollY };
    const onScreen = screenExit.x > 55 && screenExit.x < this.scale.width - 55 && screenExit.y > 180 && screenExit.y < this.scale.height - 140;
    this.exitHint.setVisible(!onScreen).setPosition(Math.max(40, Math.min(this.scale.width - 40, screenExit.x)), Math.max(170, Math.min(this.scale.height - 140, screenExit.y)));
    const secs = Math.floor(s.timeMs / 1000);
    const flags = [
      this.speed === 2 ? 'x2' : '',
      this.paused ? 'PAUSA' : '',
      this.time.now < this.qteFreezeUntil ? 'demorado por el móvil' : '',
      s.bus.blocked ? 'calle cortada: sin refuerzos' : s.bus.slowed ? 'frenado por el sindicalista' : '',
      s.cardTax ? `peaje de carta +$${s.cardTax}` : '',
    ]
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
          this.scene.start(levels[this.levelIndex + 1].mode === 'boss' ? 'boss' : 'game', { levelIndex: this.levelIndex + 1, deck: s.deck });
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
