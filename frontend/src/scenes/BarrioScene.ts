import Phaser from 'phaser';
import { barrios, hexColor, type Barrio } from '../game/barrios';
import { PORTRAIT_H, PORTRAIT_W, portraitTexture } from './barrioArt';
import { hasTexture } from './draw';
import { muteButton } from './muteButton';

/*
 * Step 1 of "Jugar": pick the neighborhood, arcade stage-select style.
 *
 *   ┌──────── ELEGÍ EL BARRIO ────────┐
 *   [retrato] [retrato] [retrato] [retrato]   ← cursor 1P blinks on the selected one
 *   [ placa ] [ placa ] [ placa ] [ placa ]
 *   ┌ NOMBRE GRANDE · cancha · rival ─── VS ┐
 *   ← → elegir · ENTER jugar · ESC menú
 *
 * Only open neighborhoods go on to the deck; locked ones shake.
 */

const PIXEL = '"Press Start 2P", monospace';
const NAVY = 0x0a1033;
const INK = 0x05081c;
const GOLD = 0xf2c200;
const CARD_W = PORTRAIT_W + 16;
const CARD_H = PORTRAIT_H + 16;
const GAP = 32;
const CARD_Y = 116;

export class BarrioScene extends Phaser.Scene {
  private index = 0;
  private cursor!: Phaser.GameObjects.Graphics;
  private tag!: Phaser.GameObjects.Text;
  private plates: Phaser.GameObjects.Graphics[] = [];
  private plateTexts: Phaser.GameObjects.Text[] = [];
  private info!: Phaser.GameObjects.Container;
  private blink = 0;

  constructor() {
    super('barrio');
  }

  create() {
    this.index = 0;
    this.plates = [];
    this.plateTexts = [];
    this.drawBackground();
    muteButton(this, this.scale.width - 32, 32);
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
    // The pixel font may still be downloading: wait for it (briefly) before laying out text.
    const font = document.fonts?.load(`16px ${PIXEL}`, 'ELEGÍ BARRIO ÁÓ') ?? Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([font, timeout])
      .catch(() => undefined)
      .then(() => {
        if (this.sys.isActive()) this.build();
      });
  }

  private build() {
    const w = this.scale.width;
    this.drawTitle(w / 2, 52);
    const x0 = (w - (barrios.length * CARD_W + (barrios.length - 1) * GAP)) / 2;
    barrios.forEach((b, i) => this.card(b, i, x0 + i * (CARD_W + GAP), CARD_Y));
    this.cursor = this.add.graphics().setDepth(10);
    this.tag = pixelText(this, 0, 0, '1P', 16, '#ffffff', '#c62828', undefined, [0.5, 0.5]).setDepth(11);
    this.info = this.add.container(0, 0);
    this.drawFooter(w);

    const kb = this.input.keyboard;
    kb?.on('keydown-LEFT', () => this.move(-1));
    kb?.on('keydown-RIGHT', () => this.move(1));
    kb?.on('keydown-ENTER', () => this.pick(barrios[this.index]));
    kb?.on('keydown-SPACE', () => this.pick(barrios[this.index]));
    this.select(0);
    this.time.addEvent({ delay: 220, loop: true, callback: () => this.paintCursor(++this.blink) });
  }

  private drawBackground() {
    const w = this.scale.width;
    const h = this.scale.height;
    if (hasTexture(this, 'fondo_menu')) this.add.image(0, 0, 'fondo_menu').setOrigin(0);
    this.add.rectangle(0, 0, w, h, NAVY, hasTexture(this, 'fondo_menu') ? 0.78 : 1).setOrigin(0);
    // CRT scanlines: one dark line every 4 px.
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.22);
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
  }

  private drawTitle(cx: number, cy: number) {
    const g = this.add.graphics();
    pixelBox(g, cx - 440, cy - 32, 880, 64, [INK, GOLD, 0xb71c1c], 0x7f0000);
    pixelText(this, cx + 4, cy + 4, 'ELEGÍ EL BARRIO A ATRAVESAR', 24, '#05081c', undefined, undefined, [0.5, 0.5]);
    pixelText(this, cx, cy, 'ELEGÍ EL BARRIO A ATRAVESAR', 24, '#ffd54f', '#05081c', undefined, [0.5, 0.5]);
  }

  private card(b: Barrio, i: number, x: number, y: number) {
    const g = this.add.graphics();
    pixelBox(g, x - 4, y - 4, CARD_W + 8, CARD_H + 8, [INK, b.abierto ? 0xffffff : 0x5a6280, INK], INK);
    const key = portraitTexture(this, b);
    const img = this.add.image(x + 8, y + 8, key).setOrigin(0);
    if (!b.abierto) {
      img.setTint(0xa8b0c8);
      this.add.rectangle(x + 8, y + 8, PORTRAIT_W, PORTRAIT_H, INK, 0.25).setOrigin(0);
      this.lockedTape(x + 8, y + 8 + PORTRAIT_H - 64);
    }

    const plate = this.add.graphics();
    const plateText = pixelText(this, x + CARD_W / 2, y + CARD_H + 32, b.nombre.toUpperCase(), 16, '#ffffff', '#05081c', undefined, [0.5, 0.5]);
    this.plates.push(plate);
    this.plateTexts.push(plateText);

    const hit = this.add.zone(x, y, CARD_W, CARD_H + 52).setOrigin(0).setInteractive({ useHandCursor: b.abierto });
    hit.on('pointerover', () => this.select(i));
    hit.on('pointerdown', () => {
      this.select(i);
      this.pick(b);
    });
  }

  /** Yellow-black hazard tape with a padlock and "PRÓXIMAMENTE", across a locked portrait. */
  private lockedTape(x: number, y: number) {
    const g = this.add.graphics();
    g.fillStyle(INK, 1).fillRect(x, y - 4, PORTRAIT_W, 44);
    g.fillStyle(GOLD, 1).fillRect(x, y, PORTRAIT_W, 36);
    g.fillStyle(0x111111, 1);
    for (let sx = -36; sx < PORTRAIT_W; sx += 24) {
      for (let k = 0; k < 9; k++) {
        const px = sx + k * 4;
        if (px >= 0 && px + 8 <= PORTRAIT_W) g.fillRect(x + px, y + 32 - k * 4, 8, 4);
      }
    }
    g.fillStyle(INK, 1).fillRect(x + 16, y + 6, PORTRAIT_W - 32, 24);
    pixelText(this, x + PORTRAIT_W / 2 + 10, y + 18, 'PRÓXIMAMENTE', 12, '#ffd54f', undefined, undefined, [0.5, 0.5]);
    // Padlock, 4 px pixels.
    const lx = x + 28;
    const ly = y + 9;
    g.fillStyle(0xaeb4c0, 1).fillRect(lx + 2, ly, 8, 4).fillRect(lx, ly + 2, 4, 8).fillRect(lx + 8, ly + 2, 4, 8);
    g.fillStyle(GOLD, 1).fillRect(lx - 2, ly + 8, 16, 12);
    g.fillStyle(INK, 1).fillRect(lx + 4, ly + 12, 4, 4);
  }

  private drawFooter(w: number) {
    const y = 690;
    pixelText(this, w / 2, y, '< >  ELEGIR     ENTER  JUGAR     ESC  MENÚ', 12, '#aeb4c0', '#05081c', undefined, [0.5, 0.5]);
    const back = pixelText(this, 40, y, '< MENÚ', 12, '#ffffff', '#05081c', undefined, [0, 0.5]);
    back.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('menu'));
    back.on('pointerover', () => recolorText(back, '#69f0ae'));
    back.on('pointerout', () => recolorText(back, '#ffffff'));
  }

  private move(dir: number) {
    this.select((this.index + dir + barrios.length) % barrios.length);
  }

  private select(i: number) {
    if (i === this.index && this.info.length > 0) return;
    this.index = i;
    this.blink = 0;
    this.paintCursor(0);
    barrios.forEach((b, k) => {
      const x = this.cardX(k);
      const on = k === i;
      this.plates[k].clear();
      pixelBox(this.plates[k], x, CARD_Y + CARD_H + 12, CARD_W, 40, [INK, on ? GOLD : 0x3a4160], on ? 0xb71c1c : 0x1b2148);
      recolorText(this.plateTexts[k], on ? '#ffd54f' : b.abierto ? '#ffffff' : '#7d86a6');
    });
    this.drawInfo(barrios[i]);
  }

  private cardX(i: number) {
    const x0 = (this.scale.width - (barrios.length * CARD_W + (barrios.length - 1) * GAP)) / 2;
    return x0 + i * (CARD_W + GAP);
  }

  /** Blinking double frame around the selected portrait, with the "1P" tag on its corner. */
  private paintCursor(tick: number) {
    const x = this.cardX(this.index);
    const c = tick % 2 === 0 ? GOLD : 0xffffff;
    this.cursor.clear();
    this.cursor.lineStyle(8, INK, 1).strokeRect(x - 12, CARD_Y - 12, CARD_W + 24, CARD_H + 24);
    this.cursor.lineStyle(4, c, 1).strokeRect(x - 10, CARD_Y - 10, CARD_W + 20, CARD_H + 20);
    // Corner brackets that pulse outwards, SFII-style.
    const o = tick % 4 < 2 ? 16 : 20;
    this.cursor.fillStyle(c, 1);
    for (const [cx, cy, sx, sy] of [
      [x - o, CARD_Y - o, 1, 1],
      [x + CARD_W + o, CARD_Y - o, -1, 1],
      [x - o, CARD_Y + CARD_H + o, 1, -1],
      [x + CARD_W + o, CARD_Y + CARD_H + o, -1, -1],
    ]) {
      this.cursor.fillRect(sx > 0 ? cx : cx - 24, sy > 0 ? cy : cy - 8, 24, 8);
      this.cursor.fillRect(sx > 0 ? cx : cx - 8, sy > 0 ? cy : cy - 24, 8, 24);
    }
    this.tag.setPosition(x + 28, CARD_Y + 4 + (tick % 4 < 2 ? 0 : -4));
  }

  /** Bottom panel: big block name, stadium, and the rival bus versus the home crowd. */
  private drawInfo(b: Barrio) {
    this.info.removeAll(true);
    const x = 80;
    const y = 480;
    const w = this.scale.width - 160;
    const h = 168;
    const g = this.add.graphics();
    pixelBox(g, x, y, w, h, [INK, GOLD, INK], 0x141a45);
    const name = b.nombre.toUpperCase();
    const shadow = pixelText(this, x + 36, y + 36, name, 40, '#05081c');
    const title = pixelText(this, x + 32, y + 32, name, 40, '#ffd54f', '#b71c1c', 8);
    const cancha = pixelText(this, x + 32, y + 92, b.cancha.toUpperCase(), 16, '#ffffff', '#05081c');
    const desc = pixelText(this, x + 32, y + 124, `EL BONDI DE ${b.visitante.toUpperCase()} CONTRA LA GENTE DE ${b.local.toUpperCase()}`, 12, '#aeb4c0', '#05081c');
    this.info.add([g, shadow, title, cancha, desc]);

    // Versus badge: rival flag VS home flag.
    const vx = x + w - 372;
    const fy = y + 28;
    this.info.add(this.flag(vx, fy, b.colorBondi, b.visitante));
    this.info.add(this.flag(vx + 212, fy, b.colorLocal, b.local));
    const vs = pixelText(this, vx + 166, fy + 32, 'VS', 24, '#ffffff', '#b71c1c', 6, [0.5, 0.5]);
    this.info.add(vs);

    const status = b.abierto ? 'ENTER PARA JUGAR' : 'PRÓXIMAMENTE';
    const st = pixelText(this, vx + 166, y + 140, status, 16, b.abierto ? '#69f0ae' : '#7d86a6', '#05081c', undefined, [0.5, 0.5]);
    this.info.add(withAccents(st));
    if (b.abierto) this.tweens.add({ targets: st, alpha: 0.15, duration: 380, yoyo: true, repeat: -1, ease: 'Stepped' });
  }

  /** A 120×64 pixel flag: main color with a diagonal band of the accent, and the club name under it. */
  private flag(x: number, y: number, colors: [string, string], club: string) {
    const [main, accent] = colors.map(hexColor);
    const g = this.add.graphics();
    g.fillStyle(INK, 1).fillRect(x - 4, y - 4, 128, 72);
    g.fillStyle(main, 1).fillRect(x, y, 120, 64);
    g.fillStyle(accent, 1);
    for (let k = 0; k < 16; k++) g.fillRect(x + 24 + k * 4, y + 60 - k * 4, 24, 4);
    const label = pixelText(this, x + 60, y + 82, club.toUpperCase(), 12, '#ffffff', '#05081c', undefined, [0.5, 0.5]);
    return [g, label];
  }

  private pick(b: Barrio) {
    if (!b.abierto) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    this.registry.set('barrio', b.id);
    this.cameras.main.flash(120, 255, 255, 255);
    this.time.delayedCall(140, () => this.scene.start('deck'));
  }
}

/**
 * Text in the pixel font, with an optional thick outline. Press Start 2P squeezes accented
 * capitals into the cap height, so accents are stripped from the string and drawn as pixel
 * ticks on a Graphics stored in the text's data (`accents`): callers that group the text must
 * group that too. The font is monospace, so every glyph sits at `index × size`.
 */
function pixelText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color: string, stroke?: string, thickness = Math.max(4, size / 4), origin: [number, number] = [0, 0]) {
  const plain = text.normalize('NFD').replace(/\u0301/g, '');
  const t = scene.add.text(x, y, plain, { fontFamily: PIXEL, fontSize: `${size}px`, color, ...(stroke ? { stroke, strokeThickness: thickness } : {}) }).setOrigin(...origin);
  const marks = [...text.normalize('NFD').matchAll(/.\u0301/g)].map((m) => [...text.normalize('NFD').slice(0, m.index)].filter((ch) => ch !== '\u0301').length);
  if (marks.length === 0) return t;
  const g = scene.add.graphics();
  const paint = (fill: string) => {
    g.clear();
    const tl = t.getTopLeft();
    const pad = stroke ? thickness / 2 : 0;
    const u = size / 8;
    for (const i of marks) {
      const left = tl.x + pad + i * size;
      const top = tl.y + pad;
      const rects: Array<[number, number]> = [[left + 2 * u, top - 2 * u], [left + 4 * u, top - 3 * u]];
      if (stroke) {
        g.fillStyle(Phaser.Display.Color.HexStringToColor(stroke).color, 1);
        for (const [rx, ry] of rects) g.fillRect(rx - pad, ry - pad, 2 * u + 2 * pad, u + 2 * pad);
      }
      g.fillStyle(Phaser.Display.Color.HexStringToColor(fill).color, 1);
      for (const [rx, ry] of rects) g.fillRect(rx, ry, 2 * u, u);
    }
  };
  paint(color);
  t.setData('accents', g);
  t.setData('paint', paint);
  return t;
}

/** Recolor a pixelText, accents included. */
function recolorText(t: Phaser.GameObjects.Text, color: string) {
  t.setColor(color);
  (t.getData('paint') as ((c: string) => void) | undefined)?.(color);
}

/** The text plus its accent marks, to add both to a container. */
function withAccents(t: Phaser.GameObjects.Text): Phaser.GameObjects.GameObject[] {
  const g = t.getData('accents') as Phaser.GameObjects.Graphics | undefined;
  return g ? [t, g] : [t];
}

/**
 * Arcade frame: nested 4 px borders (outermost first) around a filled box. The outermost border
 * skips its corners so the box reads as pixel art, not as a web rectangle.
 */
function pixelBox(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, borders: number[], fill: number) {
  borders.forEach((c, i) => {
    const d = i * 4;
    g.fillStyle(c, 1);
    if (i === 0) {
      g.fillRect(x + 4, y, w - 8, h).fillRect(x, y + 4, w, h - 8);
    } else {
      g.fillRect(x + d, y + d, w - 2 * d, h - 2 * d);
    }
  });
  const d = borders.length * 4;
  g.fillStyle(fill, 1).fillRect(x + d, y + d, w - 2 * d, h - 2 * d);
}
