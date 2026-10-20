import Phaser from 'phaser';
import { barrios, hexColor, type Barrio } from '../game/barrios';
import { cleanName, teamConfig, type Team } from '../game/team';
import { drawHouse, hasTexture } from './draw';
import { LedPanel, ledColumns, ledText } from './ledSign';
import { muteButton } from './muteButton';
import { getTeam, setTeam } from './store';
import { teamTexture } from './teamPaint';

/** Pixel font for this screen; falls back to monospace if Google Fonts does not answer. */
const PIXEL_FONT = '"Press Start 2P", monospace';
const NAVY = 0x10153a;
const PAPER = 0xf4e7c5;
const PAPER_DARK = 0xd9c79a;
const BONDI_SCALE = 4;

/*
 * Layout (1280×720):
 *
 *   [< MENÚ]        ELEGÍ EL BARRIO A INFILTRAR                   (🔊)
 *          ┌────┬──────────────────────────────────────────┐
 *          │ 01 │            L A   B O C A   (LED)          │   ← destination sign
 *          │    │  « VIA LA BOMBONERA · EL BONDI DE … »      │
 *          └────┴──────────────────────────────────────────┘
 *  ┌equipo┐ ◀       [ big bondi in the team colors ]      ▶   ┌parada┐
 *  │nombre│                                                    │info  │
 *  │color1│                                                    └──────┘
 *  │color2│
 *   ┌BOLETO┬──●──────────●──────────●──────────●──┬ keys ┐       │info │
 *   └──────┴ LA BOCA    RIVER     ARROYITO  AVELLANEDA ───┘
 */

/**
 * Step 1 of "Jugar": name and paint your team, then pick the neighborhood to sneak into.
 * Only open barrios go on to the deck. The team is saved apart from progress (see team.ts).
 */
export class BarrioScene extends Phaser.Scene {
  private index = 0;
  private bondi?: Phaser.GameObjects.Image;
  private bondiFallback?: Phaser.GameObjects.Graphics;
  private night!: Phaser.GameObjects.Rectangle;
  private pennants!: Phaser.GameObjects.Graphics;
  private bigLed!: LedPanel;
  private smallLed!: LedPanel;
  private numberLed!: LedPanel;
  private bigText = '';
  private bigReveal = 0;
  private marquee: number[] = [];
  private marqueeOffset = 0;
  private plate!: Phaser.GameObjects.Container;
  private stops: Array<{
    ring: Phaser.GameObjects.Graphics;
    label: Phaser.GameObjects.Text;
    x: number;
  }> = [];
  private marker!: Phaser.GameObjects.Graphics;
  private busy = false;
  private swapTweens: Phaser.Tweens.Tween[] = [];
  private leaving: Phaser.GameObjects.GameObject[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private team!: Team;
  private teamPanel!: Phaser.GameObjects.Container;
  private nameInput?: HTMLInputElement;

  constructor() {
    super('barrio');
  }

  create() {
    this.stops = [];
    this.timers = [];
    this.busy = false;
    this.swapTweens = [];
    this.leaving = [];
    this.team = getTeam(this);
    const saved = barrios.findIndex((b) => b.id === this.registry.get('barrio'));
    this.index = saved >= 0 ? saved : 0;
    // Draw only after the pixel font is ready, or Phaser bakes the fallback font into the texts.
    const ready = document.fonts?.load(`16px ${PIXEL_FONT}`) ?? Promise.resolve();
    let built = false;
    const build = () => {
      if (built || !this.scene.isActive()) return;
      built = true;
      this.build();
    };
    void ready.then(build, build);
    this.time.delayedCall(1500, build);
  }

  private build() {
    const w = this.scale.width;
    this.drawBackground();
    this.drawSign(w);
    this.drawTicket(w);
    this.plate = this.add.container(0, 0).setDepth(20);
    this.teamPanel = this.add.container(0, 0).setDepth(20);
    this.drawTeamPanel();
    this.drawNameInput();
    this.marker = this.add.graphics().setDepth(31);
    this.drawArrows();
    this.tweens.add({
      targets: this.marker,
      y: 6,
      duration: 260,
      yoyo: true,
      repeat: -1,
      ease: 'Stepped',
      easeParams: [2],
    });
    this.pixelButton(20, 16, 148, 40, '< MENU', () => this.scene.start('menu'));
    this.add
      .text(w / 2 + 12, 22, ledText('Elegí el barrio a infiltrar'), this.font(16, '#ffffff', 6))
      .setOrigin(0.5, 0)
      .setDepth(40);
    muteButton(this, w - 36, 36);

    const kb = this.input.keyboard;
    // Keys typed in the name field belong to the field (it handles Enter and Esc itself).
    // Check where the key came from, not the focus: the field may already have blurred.
    const unlessTyping = (fn: () => void) => (e: KeyboardEvent) => (e.target instanceof HTMLInputElement ? undefined : fn());
    kb?.on('keydown-ESC', unlessTyping(() => this.scene.start('menu')));
    kb?.on('keydown-LEFT', unlessTyping(() => this.select(this.index - 1, -1)));
    kb?.on('keydown-RIGHT', unlessTyping(() => this.select(this.index + 1, 1)));
    kb?.on('keydown-ENTER', unlessTyping(() => this.pick()));
    kb?.on('keydown-SPACE', unlessTyping(() => this.pick()));
    this.input.on('pointerdown', () => this.nameInput?.blur());

    this.show(true, 1);
    this.time.addEvent({
      delay: 45,
      loop: true,
      callback: () => this.tickLeds(),
    });
    // Diesel idle: the bondi bobs one art pixel.
    this.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => this.bondi?.setData('bob', !this.bondi.getData('bob')),
    });
  }

  update() {
    if (this.bondi && this.swapTweens.length === 0) this.bondi.y = 384 + (this.bondi.getData('bob') ? BONDI_SCALE : 0);
  }

  // ── Selection ────────────────────────────────────────────────────────────────────────────

  private select(next: number, dir: number) {
    if (this.busy) return;
    const i = (next + barrios.length) % barrios.length;
    if (i === this.index) return;
    this.index = i;
    this.show(false, dir);
  }

  private get barrio(): Barrio {
    return barrios[this.index];
  }

  private pick() {
    const b = this.barrio;
    if (!b.abierto) {
      this.cameras.main.shake(160, 0.005);
      this.setBig('FUERA DE SERVICIO');
      return;
    }
    if (this.busy) return;
    this.busy = true;
    this.saveName();
    this.registry.set('barrio', b.id);
    // The bondi leaves for the barrio, then the deck opens.
    this.tweens.add({
      targets: this.bondi ?? this.bondiFallback,
      x: '+=900',
      y: '+=120',
      duration: 520,
      ease: 'Quad.easeIn',
    });
    this.time.delayedCall(560, () => this.scene.start('deck'));
  }

  /** Repaint everything that depends on the selected barrio. `dir` is where the bondi comes from. */
  private show(first: boolean, dir: number) {
    const b = this.barrio;
    this.tweens.add({
      targets: this.night,
      alpha: b.abierto ? 0 : 0.62,
      duration: first ? 0 : 300,
    });
    this.drawPennants(b);
    this.drawPlate(b);
    this.drawStops();
    this.numberLed.show(this.numberLed.centered(String(this.index + 1).padStart(2, '0')));
    this.timers.forEach((t) => t.remove());
    this.timers = [];
    this.setBig(b.nombre);
    if (!b.abierto) {
      let flip = false;
      this.timers.push(
        this.time.addEvent({
          delay: 1700,
          loop: true,
          callback: () => {
            flip = !flip;
            this.setBig(flip ? 'PROXIMAMENTE' : b.nombre);
          },
        }),
      );
    }
    this.refreshMarquee();
    this.swapBondi(first, dir);
  }

  private refreshMarquee() {
    const b = this.barrio;
    const name = cleanName(this.team.nombre);
    const info = b.abierto
      ? `VIA ${b.cancha} · ${name} SE METE EN LA CASA DE ${b.local}`
      : `FUERA DE SERVICIO · VIA ${b.cancha} · CASA DE ${b.local} · PROXIMAMENTE`;
    this.marquee = ledColumns(`${info} ·   `);
    this.marqueeOffset = 0;
  }

  private setBig(text: string) {
    this.bigText = text;
    this.bigReveal = 0;
  }

  private tickLeds() {
    // Destination: lights column by column, like the real signs when they change.
    this.bigReveal = Math.min(this.bigLed.cols, this.bigReveal + 8);
    this.bigLed.show(this.bigLed.centered(this.bigText), this.bigReveal);
    // Second line: scrolling marquee.
    const n = this.marquee.length;
    if (n === 0) return;
    this.marqueeOffset = (this.marqueeOffset + 1) % n;
    const cols = Array.from({ length: this.smallLed.cols }, (_, i) => this.marquee[(i + this.marqueeOffset) % n]);
    this.smallLed.show(cols);
  }

  // ── Bondi ────────────────────────────────────────────────────────────────────────────────

  private swapBondi(first: boolean, dir: number) {
    const b = this.barrio;
    const cx = 640;
    const cy = 384;
    const key = teamTexture(this, 'bondi_se', this.team.colores);
    // A new arrow press finishes the running swap at once, so fast presses never get lost.
    this.swapTweens.splice(0).forEach((t) => t.stop());
    this.leaving.splice(0).forEach((o) => o.destroy());
    const old = this.bondi ?? this.bondiFallback;
    old?.setPosition(cx, cy).setAlpha(1);
    let fresh: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
    if (key) {
      const img = this.add.image(cx, cy, key).setScale(BONDI_SCALE).setDepth(10);
      img.setInteractive({ useHandCursor: b.abierto, pixelPerfect: true }).on('pointerdown', () => this.pick());
      this.bondi = img;
      fresh = img;
    } else {
      const g = this.add.graphics().setDepth(10);
      drawBusPlaceholder(g, 0, 0, this.team.colores, 3);
      g.setPosition(cx, cy);
      this.bondiFallback = g;
      fresh = g;
    }
    if (first) return;
    if (old) {
      this.leaving.push(old);
      this.swapTweens.push(
        this.tweens.add({
          targets: old,
          x: cx + dir * 760,
          alpha: 0,
          duration: 240,
          ease: 'Quad.easeIn',
        }),
      );
    }
    fresh.x = cx - dir * 760;
    const enter = this.tweens.add({
      targets: fresh,
      x: cx,
      duration: 380,
      delay: 120,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.swapTweens = [];
        this.leaving.splice(0).forEach((o) => o.destroy());
      },
    });
    this.swapTweens.push(enter);
  }

  // ── Background ───────────────────────────────────────────────────────────────────────────

  private drawBackground() {
    const { width: w, height: h } = this.scale;
    if (hasTexture(this, 'fondo_menu')) {
      this.add.image(0, 0, 'fondo_menu').setOrigin(0);
    } else {
      this.add.rectangle(0, 0, w, h, 0x5b8fd6).setOrigin(0);
      const g = this.add.graphics();
      for (let i = 0; i < 16; i++) drawHouse(g, 40 + i * 82, 520 + (i % 2) * 6, i * 5 + 1);
      this.add.rectangle(0, 520, w, h - 520, 0x8d8473).setOrigin(0);
    }
    // Top shade so the sign reads, and a road shadow under the bondi.
    this.add.rectangle(0, 0, w, 196, 0x0a0d24, 0.35).setOrigin(0);
    this.drawBondiShadow();
    // Locked barrios are shown at night, out of service.
    this.night = this.add.rectangle(0, 0, w, h, 0x0b1033, 1).setOrigin(0).setAlpha(0).setDepth(2);
    this.pennants = this.add.graphics().setDepth(3);
  }

  /** Stepped shadow under the isometric bondi, following its wheel line. */
  private drawBondiShadow() {
    const g = this.add.graphics().setDepth(5);
    for (let y = 0; y < 72; y += 4) {
      const x0 = 420 + y * 0.9;
      const x1 = 640 + y * 3.2;
      g.fillStyle(0x0a0d24, 0.32).fillRect(Math.round(x0 / 4) * 4, 476 + y, Math.round((x1 - x0) / 4) * 4, 4);
    }
  }

  /** Banderines across the street in the home club's colors. */
  private drawPennants(b: Barrio) {
    const g = this.pennants.clear();
    const [c1, c2] = b.colorLocal.map(hexColor);
    for (let x = 0; x < 1280; x += 4) {
      const t = (x % 640) / 640;
      const y = 214 + Math.round((Math.sin(t * Math.PI) * 28) / 4) * 4;
      g.fillStyle(0x1b1b1b, 1).fillRect(x, y, 4, 4);
      if (x % 48 === 0) {
        const color = (x / 48) % 2 === 0 ? c1 : c2;
        for (let r = 0; r < 7; r++) {
          const half = 10 - r * 1.5;
          g.fillStyle(color, 1).fillRect(x + 12 - Math.round(half / 2) * 2, y + 4 + r * 4, Math.round(half / 2) * 4, 4);
        }
      }
    }
  }

  // ── Destination sign ─────────────────────────────────────────────────────────────────────

  private drawSign(w: number) {
    const x = 192;
    const y = 56;
    const sw = w - 2 * x;
    const sh = 120;
    const g = this.add.graphics().setDepth(30);
    chamferBox(g, x - 8, y - 8, sw + 16, sh + 16, 0x2b2f3a, NAVY);
    g.fillStyle(0x3d4352, 1).fillRect(x - 4, y - 4, sw + 8, 4);
    chamferBox(g, x, y, 124, sh, 0x050505, 0x050505);
    chamferBox(g, x + 132, y, sw - 132, sh, 0x050505, 0x050505);
    // Bolts.
    for (const bx of [x - 2, x + sw - 2]) g.fillStyle(0x8a90a0, 1).fillRect(bx, y + sh / 2 - 2, 4, 4);
    this.numberLed = new LedPanel(this, x + 14, y + 36, 16, 6);
    this.numberLed.g.setDepth(31);
    this.bigLed = new LedPanel(this, x + 142, y + 12, Math.floor((sw - 152) / 7), 7);
    this.bigLed.g.setDepth(31);
    this.smallLed = new LedPanel(this, x + 142, y + 76, Math.floor((sw - 152) / 4), 4);
    this.smallLed.g.setDepth(31);
  }

  // ── Bus-stop plate (info) ────────────────────────────────────────────────────────────────

  private drawPlate(b: Barrio) {
    this.plate.removeAll(true);
    const x = 1028;
    const y = 236;
    const pw = 228;
    const ph = 236;
    const [home, homeAccent] = b.colorLocal.map(hexColor);
    const g = this.add.graphics();
    // Pole.
    g.fillStyle(NAVY, 1).fillRect(x + pw / 2 - 8, y + ph - 4, 16, 572 - y - ph + 4);
    g.fillStyle(0x9aa3b5, 1).fillRect(x + pw / 2 - 4, y + ph - 4, 8, 572 - y - ph);
    g.fillStyle(0x000000, 0.35).fillRect(x + pw / 2 - 28, 572, 56, 8);
    chamferBox(g, x, y, pw, ph, PAPER, NAVY);
    g.fillStyle(home, 1).fillRect(x + 4, y + 4, pw - 8, 56);
    g.fillStyle(homeAccent, 1).fillRect(x + 4, y + 60, pw - 8, 8);
    const lock = !b.abierto;
    const texts = [
      this.add.text(x + pw / 2, y + 20, ledText(b.nombre), this.font(16, '#ffffff', 6)).setOrigin(0.5, 0),
      this.add.text(x + pw / 2, y + 84, ledText(b.cancha), this.font(8, '#3a3f52', 0, pw - 24)).setOrigin(0.5, 0),
      this.add
        .text(x + pw / 2, y + 112, `${cleanName(this.team.nombre)}\nse mete en\nla casa de\n${b.local}`, {
          ...this.font(8, '#10153a', 0, pw - 24),
          align: 'center',
          lineSpacing: 6,
        })
        .setOrigin(0.5, 0),
    ];
    const by = y + ph - 52;
    if (lock) {
      chamferBox(g, x + 16, by, pw - 32, 36, 0x5a6070, NAVY);
      drawPadlock(g, x + 30, by + 8);
      texts.push(this.add.text(x + pw / 2 + 12, by + 18, 'PROXIMAMENTE', this.font(8, '#e3e6ee')).setOrigin(0.5));
    } else {
      chamferBox(g, x + 16, by, pw - 32, 36, 0xc62828, NAVY);
      g.fillStyle(0xe53935, 1).fillRect(x + 20, by + 4, pw - 40, 4);
      const go = this.add.text(x + pw / 2, by + 19, '¡SUBI!  ENTER', this.font(8, '#ffffff', 4)).setOrigin(0.5);
      texts.push(go);
      const hit = this.add
        .zone(x + 16, by, pw - 32, 36)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.pick());
      this.plate.add(hit);
      this.timers.push(
        this.time.addEvent({
          delay: 450,
          loop: true,
          callback: () => go.setVisible(!go.visible),
        }),
      );
    }
    this.plate.addAt(g, 0);
    this.plate.add(texts);
  }

  // ── Ticket with the route ────────────────────────────────────────────────────────────────

  private drawTicket(w: number) {
    const x = 24;
    const y = 600;
    const tw = w - 48;
    const th = 104;
    const g = this.add.graphics().setDepth(30);
    chamferBox(g, x, y, tw, th, PAPER, NAVY);
    // Perforations and stub separators.
    for (let py = y + 12; py < y + th - 8; py += 12)
      g.fillStyle(NAVY, 1)
        .fillRect(x + 200, py, 4, 4)
        .fillRect(x + tw - 200, py, 4, 4);
    g.fillStyle(PAPER_DARK, 1).fillRect(x + 4, y + th - 12, tw - 8, 8);
    this.add
      .text(x + 100, y + 18, 'BOLETO', this.font(16, '#c62828'))
      .setOrigin(0.5, 0)
      .setDepth(31);
    this.add
      .text(x + 100, y + 48, 'IDA · 1 CLASICO', this.font(8, '#10153a'))
      .setOrigin(0.5, 0)
      .setDepth(31);
    this.add
      .text(x + 100, y + 68, 'Nº 001-1905', this.font(8, '#6b6550'))
      .setOrigin(0.5, 0)
      .setDepth(31);
    const hint = ['< >  CAMBIAR', 'ENTER  SUBIR', 'ESC  MENU'];
    hint.forEach((t, i) =>
      this.add
        .text(x + tw - 100, y + 22 + i * 22, t, this.font(8, '#10153a'))
        .setOrigin(0.5, 0)
        .setDepth(31),
    );

    const left = x + 280;
    const right = x + tw - 280;
    const lineY = y + 38;
    g.fillStyle(NAVY, 1).fillRect(left, lineY - 4, right - left, 8);
    g.fillStyle(0xffb300, 1).fillRect(left, lineY - 2, right - left, 4);
    barrios.forEach((b, i) => {
      const sx = left + Math.round(((right - left) * i) / (barrios.length - 1));
      const ring = this.add.graphics().setDepth(31);
      const label = this.add
        .text(sx, lineY + 30, ledText(b.nombre), this.font(8, '#10153a'))
        .setOrigin(0.5, 0)
        .setDepth(31);
      const hit = this.add
        .zone(sx - 80, y + 4, 160, th - 8)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => (i === this.index ? this.pick() : this.select(i, i > this.index ? 1 : -1)));
      this.stops.push({ ring, label, x: sx });
    });
  }

  private drawStops() {
    const lineY = 638;
    this.stops.forEach((s, i) => {
      const b = barrios[i];
      const on = i === this.index;
      const g = s.ring.clear();
      const r = on ? 26 : 20;
      pixelDisc(g, s.x, lineY, r + 4, NAVY);
      pixelDisc(g, s.x, lineY, r, hexColor(b.colorLocal[0]));
      pixelDisc(g, s.x, lineY, r - 6, hexColor(b.colorLocal[1]));
      drawBusPlaceholder(g, s.x, lineY + 1, this.team.colores, on ? 1.5 : 1);
      if (!b.abierto) {
        pixelDisc(g, s.x, lineY, r, 0x10153a, 0.45);
        drawPadlock(g, s.x + r - 10, lineY - r - 6);
      }
      s.label.setColor(on ? '#c62828' : b.abierto ? '#10153a' : '#8a8470');
    });
    const sx = this.stops[this.index].x;
    const m = this.marker.clear();
    // "You are here" arrow above the selected stop.
    for (let r = 0; r < 6; r++) {
      m.fillStyle(NAVY, 1).fillRect(sx - 28 + r * 4, 560 + r * 4, 56 - r * 8, 8);
      m.fillStyle(0xffb300, 1).fillRect(sx - 24 + r * 4, 560 + r * 4, 48 - r * 8, 4);
    }
  }

  private drawArrows() {
    const make = (cx: number, dir: number) => {
      const g = this.add.graphics().setDepth(25);
      for (let r = 0; r < 9; r++) {
        const half = 9 - Math.abs(4 - r) * 2;
        const x0 = dir > 0 ? cx - 18 : cx + 18 - half * 4;
        g.fillStyle(NAVY, 1).fillRect(x0 - 4, 368 + r * 4 - 4, half * 4 + 8, 12);
      }
      for (let r = 0; r < 9; r++) {
        const half = 9 - Math.abs(4 - r) * 2;
        const x0 = dir > 0 ? cx - 18 : cx + 18 - half * 4;
        g.fillStyle(0xffb300, 1).fillRect(x0, 368 + r * 4, half * 4, 4);
      }
      const hit = this.add
        .zone(cx - 40, 340, 80, 96)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.select(this.index + dir, dir));
      this.tweens.add({
        targets: g,
        x: dir * 6,
        duration: 300,
        yoyo: true,
        repeat: -1,
        ease: 'Stepped',
        easeParams: [2],
      });
    };
    make(300, -1);
    make(976, 1);
  }

  // ── Team: name and colors ────────────────────────────────────────────────────────────────

  private saveName() {
    const nombre = cleanName(this.nameInput?.value ?? this.team.nombre);
    if (this.nameInput) this.nameInput.value = nombre;
    this.setTeamData({ ...this.team, nombre });
  }

  private setTeamData(t: Team) {
    this.team = t;
    setTeam(this, t);
  }

  /** Paint the team with a palette color: slot 0 is the main paint, slot 1 the accent. */
  private paint(slot: 0 | 1, hex: string) {
    const colores: [string, string] = [...this.team.colores];
    colores[slot] = hex;
    this.setTeamData({ ...this.team, colores });
    this.drawTeamPanel();
    this.drawStops();
    const key = teamTexture(this, 'bondi_se', colores);
    if (key && this.bondi) {
      this.bondi.setTexture(key);
      // A little hop so the new paint job is noticed.
      this.tweens.add({ targets: this.bondi, scaleY: BONDI_SCALE * 1.06, duration: 90, yoyo: true });
    } else if (this.bondiFallback) {
      drawBusPlaceholder(this.bondiFallback.clear(), 0, 0, colores, 3);
    }
  }

  private static readonly TEAM_BOX = { x: 24, y: 236, w: 228, h: 340 };

  private drawTeamPanel() {
    this.teamPanel.removeAll(true);
    const { x, y, w: pw, h: ph } = BarrioScene.TEAM_BOX;
    const [main, accent] = this.team.colores.map(hexColor);
    const g = this.add.graphics();
    chamferBox(g, x, y, pw, ph, PAPER, NAVY);
    g.fillStyle(main, 1).fillRect(x + 4, y + 4, pw - 8, 56);
    g.fillStyle(accent, 1).fillRect(x + 4, y + 60, pw - 8, 8);
    const texts: Phaser.GameObjects.GameObject[] = [
      this.add.text(x + pw / 2, y + 16, 'ELEGI LOS COLORES\nDE TU EQUIPO', { ...this.font(8, '#ffffff', 4), align: 'center', lineSpacing: 8 }).setOrigin(0.5, 0),
      this.add.text(x + 16, y + 80, 'NOMBRE', this.font(8, '#10153a')),
    ];
    // Frame for the DOM name field.
    chamferBox(g, x + 12, y + 96, pw - 24, 32, 0xffffff, NAVY);
    const swatches = (label: string, slot: 0 | 1, top: number) => {
      texts.push(this.add.text(x + 16, top, label, this.font(8, '#10153a')));
      teamConfig.paleta.forEach((c, i) => {
        const sx = x + 16 + (i % 6) * 34;
        const sy = top + 16 + Math.floor(i / 6) * 34;
        const on = this.team.colores[slot] === c.hex;
        if (on) chamferBox(g, sx - 4, sy - 4, 36, 36, 0xffb300, NAVY);
        chamferBox(g, sx, sy, 28, 28, hexColor(c.hex), NAVY);
        const hit = this.add.zone(sx - 2, sy - 2, 32, 32).setOrigin(0).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => this.paint(slot, c.hex));
        texts.push(hit);
      });
    };
    swatches('COLOR 1', 0, y + 144);
    swatches('COLOR 2', 1, y + 244);
    this.teamPanel.add(g);
    this.teamPanel.add(texts);
  }

  /** The name is a real <input> over the canvas, so typing, accents and paste work as usual. */
  private drawNameInput() {
    const { x, y, w: pw } = BarrioScene.TEAM_BOX;
    const el = document.createElement('input');
    el.type = 'text';
    el.maxLength = teamConfig.largoMaximo;
    el.value = this.team.nombre;
    el.spellcheck = false;
    el.setAttribute('aria-label', 'Nombre de tu equipo');
    Object.assign(el.style, {
      width: `${pw - 40}px`,
      height: '24px',
      border: 'none',
      outline: 'none',
      background: 'transparent',
      color: '#10153a',
      font: `10px ${PIXEL_FONT}`,
      textTransform: 'uppercase',
      padding: '0',
    });
    el.addEventListener('input', () => {
      this.team = { ...this.team, nombre: el.value };
      this.drawPlate(this.barrio);
      this.refreshMarquee();
    });
    el.addEventListener('blur', () => this.saveName());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') el.blur();
    });
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.add.dom(x + 20, y + 100, el).setOrigin(0).setDepth(45);
    this.nameInput = el;
  }

  private pixelButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void) {
    const g = this.add.graphics().setDepth(40);
    const paint = (hover: boolean) => {
      g.clear();
      chamferBox(g, x, y, w, h, hover ? 0xffb300 : 0x2b2f3a, NAVY);
    };
    paint(false);
    const t = this.add
      .text(x + w / 2, y + h / 2 + 1, label, this.font(8, '#ffffff', 4))
      .setOrigin(0.5)
      .setDepth(41);
    const hit = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(42);
    hit.on('pointerover', () => (paint(true), t.setColor('#10153a')));
    hit.on('pointerout', () => (paint(false), t.setColor('#ffffff')));
    hit.on('pointerdown', onClick);
  }

  private font(size: number, color: string, stroke = 0, wrap?: number): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: PIXEL_FONT,
      fontSize: `${size}px`,
      color,
      stroke: '#10153a',
      strokeThickness: stroke,
      ...(wrap ? { wordWrap: { width: wrap }, align: 'center' } : {}),
    };
  }
}

/** Box with 4 px cut corners and a 4 px outline: the arcade panel used all over this screen. */
function chamferBox(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, fill: number, outline: number) {
  g.fillStyle(outline, 1)
    .fillRect(x + 4, y, w - 8, h)
    .fillRect(x, y + 4, w, h - 8);
  g.fillStyle(fill, 1).fillRect(x + 4, y + 4, w - 8, h - 8);
}

/** Filled circle built from 2 px rows, so its edge stays stepped like the sprites. */
function pixelDisc(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, color: number, alpha = 1) {
  g.fillStyle(color, alpha);
  for (let y = -r; y < r; y += 2) {
    const half = Math.floor(Math.sqrt(r * r - (y + 1) * (y + 1)) / 2) * 2;
    g.fillRect(cx - half, cy + y, half * 2, 2);
  }
}

/** Side-view pixel bus in the team colors (stop badges, and the fallback when the PNG is missing). */
function drawBusPlaceholder(g: Phaser.GameObjects.Graphics, cx: number, cy: number, colores: [string, string], scale: number, dim = false) {
  const [body, stripe] = colores.map(hexColor);
  const u = Math.max(1, Math.round(2 * scale)) * (scale >= 3 ? 2 : 1);
  const px = (x: number, y: number, w: number, h: number, c: number) => g.fillStyle(c, dim ? 0.55 : 1).fillRect(cx + x * u, cy + y * u, w * u, h * u);
  px(-9, -6, 18, 1, NAVY);
  px(-10, -5, 20, 9, NAVY);
  px(-9, -5, 18, 8, body);
  px(-8, -4, 14, 3, 0x8ec5f0);
  px(7, -4, 2, 5, 0x8ec5f0);
  px(-2, -5, 2, 8, stripe);
  px(0, -2, 2, 5, stripe);
  px(-7, 3, 4, 3, NAVY);
  px(4, 3, 4, 3, NAVY);
  px(-6, 4, 2, 1, 0x9e9e9e);
  px(5, 4, 2, 1, 0x9e9e9e);
}

function drawPadlock(g: Phaser.GameObjects.Graphics, x: number, y: number) {
  g.fillStyle(NAVY, 1)
    .fillRect(x + 2, y, 12, 4)
    .fillRect(x, y + 2, 4, 8)
    .fillRect(x + 12, y + 2, 4, 8);
  g.fillStyle(NAVY, 1).fillRect(x - 2, y + 8, 20, 14);
  g.fillStyle(0xffb300, 1).fillRect(x, y + 10, 16, 10);
  g.fillStyle(NAVY, 1).fillRect(x + 6, y + 12, 4, 6);
}
