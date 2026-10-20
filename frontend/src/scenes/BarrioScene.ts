import Phaser from 'phaser';
import { barrios, type Barrio } from '../game/barrios';
import { drawHouse, hasTexture } from './draw';
import { muteButton } from './muteButton';
import { CREAM, NAVY, corrugated, diamond, filete, padlock, pixelTexture, plank, recolorBus, rect, rust, shade, weather } from './chapa';

/** Pixel fonts loaded from Google Fonts in index.html; monospace if they never arrive. */
const PIXEL = '"Silkscreen", monospace';
const TALL = '"VT323", monospace';

/** Every sign is drawn in art pixels of this many screen pixels. */
const S = 4;
/** Sign size in art pixels. */
const SW = 72;
const SH = 118;
/** Window where the rival bus shows, in art pixels inside the sign. */
const WIN = { x: 6, y: 22, w: 60, h: 50 };

/**
 * Step 1 of "Jugar": pick the neighborhood. Each one is a painted sheet-metal sign hanging over
 * a Caminito street, with the rival's bus in its window. Only open ones go on to the deck.
 */
export class BarrioScene extends Phaser.Scene {
  private signs: Phaser.GameObjects.Container[] = [];
  private focus = 0;
  private outline?: Phaser.GameObjects.Graphics;
  private baseY = 0;

  constructor() {
    super('barrio');
  }

  create() {
    this.signs = [];
    this.focus = 0;
    this.background();
    muteButton(this, this.scale.width - 32, 32);
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
    // Draw the text only once the pixel fonts are ready; give up waiting after 1.5 s.
    const fonts = Promise.all([document.fonts.load(`700 16px ${PIXEL}`), document.fonts.load(`16px ${PIXEL}`), document.fonts.load(`20px ${TALL}`)]);
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    void Promise.race([fonts, timeout])
      .catch(() => undefined)
      .then(() => {
        if (this.sys.isActive()) this.build();
      });
  }

  private background() {
    const w = this.scale.width;
    const h = this.scale.height;
    if (hasTexture(this, 'fondo_menu')) {
      this.add.image(0, 0, 'fondo_menu').setOrigin(0).setDisplaySize(w, h);
    } else {
      this.add.rectangle(0, 0, w, h, 0x5aa0e6).setOrigin(0);
      const g = this.add.graphics();
      for (let i = 0; i < 16; i++) drawHouse(g, 40 + i * 82, h - 10 + (i % 2) * 6, i * 5 + 1);
    }
    // Dusk over the street, so the signs read first.
    this.add.rectangle(0, 0, w, h, 0x0d1b3d, 0.5).setOrigin(0);
  }

  private build() {
    const w = this.scale.width;
    this.titleSign(w / 2, 16);

    const gap = 16;
    const total = barrios.length * SW * S + (barrios.length - 1) * gap;
    const x0 = Math.round((w - total) / 2);
    this.baseY = 140;
    this.cable(this.baseY - 20);
    barrios.forEach((b, i) => this.signs.push(this.sign(b, i, x0 + i * (SW * S + gap), this.baseY)));

    this.outline = this.add.graphics().setDepth(5);
    this.tweens.add({ targets: this.outline, alpha: 0.35, duration: 420, yoyo: true, repeat: -1 });

    this.menuPlank(40, 640);
    this.add
      .text(w / 2, 664, '◄ ► elegir barrio    ENTER entrar    ESC menú', { fontFamily: TALL, fontSize: '26px', color: CREAM, stroke: NAVY, strokeThickness: 6 })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-LEFT', () => this.setFocus((this.focus + barrios.length - 1) % barrios.length));
    this.input.keyboard?.on('keydown-RIGHT', () => this.setFocus((this.focus + 1) % barrios.length));
    this.input.keyboard?.on('keydown-ENTER', () => this.pick(this.focus));
    this.setFocus(0, true);
  }

  /** Black fileteado sign with the screen title, hanging from the top edge. */
  private titleSign(cx: number, y: number) {
    const tw = 204;
    const th = 20;
    pixelTexture(this, 'chapa_titulo', tw, th, (ctx) => {
      rect(ctx, 0, 0, tw, th, NAVY);
      rect(ctx, 1, 1, tw - 2, th - 2, '#141414');
      filete(ctx, 2, 2, tw - 4, th - 4, '#f2c200', '#e53935');
      for (const x of [12, tw - 13]) diamond(ctx, x, th / 2, '#43a047', '#fbecdc');
    });
    const g = this.add.graphics();
    g.fillStyle(0x1a1a1a, 1);
    for (const x of [cx - (tw * S) / 2 + 48, cx + (tw * S) / 2 - 52]) g.fillRect(x, 0, 4, y + 4);
    this.add.image(cx, y, 'chapa_titulo').setOrigin(0.5, 0).setScale(S);
    this.add
      
      .text(cx, y + (th * S) / 2, 'ELEGÍ EL BARRIO A ATRAVESAR', { fontFamily: PIXEL, fontSize: '32px', fontStyle: 'bold', color: CREAM })
      .setOrigin(0.5)
      .setShadow(4, 4, '#c62828', 0, false, true);
  }

  /** The overhead wire the signs hang from, sagging between the two sides of the street. */
  private cable(y: number) {
    const g = this.add.graphics();
    const w = this.scale.width;
    g.fillStyle(0x111111, 1);
    for (let x = 0; x < w; x += 4) {
      const t = x / w;
      const sag = Math.round((Math.sin(t * Math.PI) * 10) / 4) * 4;
      g.fillRect(x, y + sag, 4, 4);
    }
  }

  private sign(b: Barrio, i: number, x: number, y: number) {
    const [home, homeAccent] = b.colorLocal;
    const metal = b.abierto ? home : weather(home, 0.45);
    const line = b.abierto ? (homeAccent === '#ffffff' ? CREAM : homeAccent) : '#b9a68a';
    const accent = b.abierto ? '#e53935' : '#6b4a2e';
    const key = `chapa_${b.id}`;
    pixelTexture(this, key, SW, SH, (ctx) => {
      rect(ctx, 0, 0, SW, SH, NAVY);
      corrugated(ctx, 1, 1, SW - 2, SH - 2, metal);
      if (!b.abierto) rust(ctx, 1, 1, SW - 2, SH - 2, i * 17 + 3);
      filete(ctx, 2, 2, SW - 4, SH - 4, line, accent);
      // Name cartouche.
      rect(ctx, 6, 7, SW - 12, 12, NAVY);
      rect(ctx, 7, 8, SW - 14, 1, shade(line, 0.8));
      rect(ctx, 7, 17, SW - 14, 1, shade(line, 0.8));
      diamond(ctx, 4, 13, line, accent);
      diamond(ctx, SW - 5, 13, line, accent);
      // Window with sky, bunting in the home colors and cobblestones.
      rect(ctx, WIN.x - 1, WIN.y - 1, WIN.w + 2, WIN.h + 2, NAVY);
      for (let r = 0; r < WIN.h; r++) {
        const sky = r < 16 ? '#6fb6f2' : r < 30 ? '#8cc6f4' : r < 36 ? '#a9d4f5' : '#8d8478';
        rect(ctx, WIN.x, WIN.y + r, WIN.w, 1, sky);
      }
      for (let k = 0; k < 30; k++) {
        const cx = WIN.x + ((k * 7) % WIN.w);
        const cy = WIN.y + 37 + ((k * 5) % 12);
        rect(ctx, cx, cy, 3, 1, k % 2 ? '#b3a58e' : '#6f675c');
      }
      for (let k = 0; k < WIN.w; k += 6) {
        const sag = Math.round(Math.sin((k / WIN.w) * Math.PI) * 3);
        const c = (k / 6) % 2 ? homeAccent : home;
        rect(ctx, WIN.x + k, WIN.y + 1 + sag, 5, 1, '#333');
        rect(ctx, WIN.x + k + 1, WIN.y + 2 + sag, 3, 2, c);
        rect(ctx, WIN.x + k + 2, WIN.y + 4 + sag, 1, 1, c);
      }
      // Text plate.
      rect(ctx, 6, 75, SW - 12, 24, NAVY);
      rect(ctx, 7, 76, SW - 14, 1, shade(line, 0.7));
      rect(ctx, 7, 97, SW - 14, 1, shade(line, 0.7));
      // Bottom plaque.
      if (b.abierto) {
        rect(ctx, 12, 102, SW - 24, 12, NAVY);
        rect(ctx, 13, 103, SW - 26, 10, '#c62828');
        rect(ctx, 13, 103, SW - 26, 1, '#ef5350');
        rect(ctx, 13, 112, SW - 26, 1, '#8e1b1b');
      } else {
        rect(ctx, 8, 102, SW - 16, 12, NAVY);
        for (let r = 0; r < 10; r++) rect(ctx, 9, 103 + r, SW - 18, 1, r % 5 === 0 ? '#7d5329' : r < 5 ? '#a5733e' : '#93652f');
        rect(ctx, 11, 107, 1, 1, '#dfe4ea');
        rect(ctx, SW - 12, 107, 1, 1, '#dfe4ea');
      }
    });

    const c = this.add.container(x, y).setData('x', x);
    const img = this.add.image(0, 0, key).setOrigin(0).setScale(S);
    c.add(img);
    // Chains to the wire.
    const chains = this.add.graphics();
    chains.fillStyle(0x111111, 1);
    for (const hx of [40, SW * S - 44]) {
      for (let k = 0; k < 4; k++) chains.fillRect(hx + (k % 2) * 4 - 2, -20 + k * 5, 4, 4);
    }
    c.add(chains);

    const winCx = (WIN.x + WIN.w / 2) * S;
    const winBottom = (WIN.y + WIN.h) * S;
    if (hasTexture(this, `barrio_${b.id}`)) {
      c.add(this.add.image(winCx, (WIN.y + WIN.h / 2) * S, `barrio_${b.id}`).setDisplaySize(WIN.h * S, WIN.h * S));
    } else {
      const busKey = `bondi_rival_${b.id}`;
      const size = recolorBus(this, 'bondi_se', busKey, b.colorBondi[0], b.colorBondi[1]);
      if (size) {
        c.add(this.add.image(winCx + 2, winBottom + 6, busKey).setOrigin(0.5, 1).setScale(2));
      } else {
        c.add(this.placeholderBus(winCx, winBottom - 40, b));
      }
    }

    if (!b.abierto) {
      const lockKey = `chapa_lock_${b.id}`;
      pixelTexture(this, lockKey, SW, SH, (ctx) => {
        ctx.fillStyle = 'rgba(13,27,61,0.5)';
        ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
        plank(ctx, WIN.x - 2, WIN.y + 8, WIN.x + WIN.w + 1, WIN.y + WIN.h - 12);
        plank(ctx, WIN.x - 2, WIN.y + WIN.h - 8, WIN.x + WIN.w + 1, WIN.y + 10);
        padlock(ctx, WIN.x + WIN.w / 2 - 4, WIN.y + WIN.h / 2 - 4);
      });
      c.add(this.add.image(0, 0, lockKey).setOrigin(0).setScale(S));
    }

    const cx = (SW * S) / 2;
    const nameColor = b.abierto ? (homeAccent === '#ffffff' ? CREAM : homeAccent) : '#c9b79a';
    c.add(
      this.add
        .text(cx, 13 * S + 2, b.nombre.toUpperCase(), { fontFamily: PIXEL, fontSize: '24px', fontStyle: 'bold', color: nameColor })
        .setOrigin(0.5)
        .setShadow(4, 4, b.abierto ? '#c62828' : '#3b2614', 0, false, true),
    );
    const muted = b.abierto ? CREAM : '#a99c88';
    c.add(this.add.text(cx, 81 * S, b.cancha, { fontFamily: TALL, fontSize: '26px', color: b.abierto ? '#ffd54f' : muted }).setOrigin(0.5));
    c.add(
      this.add
        .text(cx, 92 * S, `El bondi de ${b.visitante}\ncontra ${b.local}`, { fontFamily: TALL, fontSize: '20px', color: muted, align: 'center', lineSpacing: -4 })
        .setOrigin(0.5),
    );
    c.add(
      this.add
        .text(cx, 108 * S + 2, b.abierto ? '¡ENTRAR!' : 'PRÓXIMAMENTE', { fontFamily: PIXEL, fontSize: b.abierto ? '24px' : '16px', fontStyle: 'bold', color: b.abierto ? '#ffffff' : '#2a1a0c' })
        .setOrigin(0.5)
        .setShadow(b.abierto ? 2 : 0, b.abierto ? 2 : 0, NAVY, 0, false, true),
    );

    img.setInteractive({ useHandCursor: b.abierto });
    img.on('pointerover', () => this.setFocus(i));
    img.on('pointerdown', () => this.pick(i));
    return c;
  }

  /** Simple side bus in the rival colors, for when the bus sprite is missing. */
  private placeholderBus(x: number, y: number, b: Barrio) {
    const [body, stripe] = b.colorBondi.map((h) => parseInt(h.slice(1), 16));
    const g = this.add.graphics();
    g.fillStyle(body, 1).fillRect(x - 88, y - 36, 176, 72);
    g.fillStyle(stripe, 1).fillRect(x - 20, y - 36, 24, 72);
    g.fillStyle(0x6fb6f2, 1).fillRect(x - 80, y - 28, 160, 20);
    g.fillStyle(0x111111, 1).fillRect(x - 64, y + 28, 24, 24).fillRect(x + 40, y + 28, 24, 24);
    return g;
  }

  private menuPlank(x: number, y: number) {
    pixelTexture(this, 'chapa_menu', 52, 12, (ctx) => {
      rect(ctx, 0, 0, 52, 12, NAVY);
      for (let r = 0; r < 10; r++) rect(ctx, 1, 1 + r, 50, 1, r === 0 ? '#c8955a' : r < 5 ? '#a5733e' : '#93652f');
      rect(ctx, 3, 5, 1, 1, '#dfe4ea');
      rect(ctx, 48, 5, 1, 1, '#dfe4ea');
    });
    const img = this.add.image(x, y, 'chapa_menu').setOrigin(0).setScale(S);
    const text = this.add.text(x + 26 * S, y + 6 * S + 2, '< MENÚ', { fontFamily: PIXEL, fontSize: '24px', fontStyle: 'bold', color: CREAM }).setOrigin(0.5).setShadow(2, 2, NAVY, 0, false, true);
    img.setInteractive({ useHandCursor: true });
    img.on('pointerover', () => text.setColor('#ffd54f'));
    img.on('pointerout', () => text.setColor(CREAM));
    img.on('pointerdown', () => this.scene.start('menu'));
  }

  private setFocus(i: number, instant = false) {
    if (i === this.focus && !instant) return;
    const prev = this.signs[this.focus];
    if (prev && prev !== this.signs[i]) {
      this.tweens.killTweensOf(prev);
      prev.x = prev.getData('x') as number;
      this.tweens.add({ targets: prev, y: this.baseY, duration: 120 });
      prev.setDepth(0);
    }
    this.focus = i;
    const c = this.signs[i];
    this.tweens.killTweensOf(c);
    c.x = c.getData('x') as number;
    c.setDepth(1);
    this.tweens.add({ targets: c, y: this.baseY - 12, duration: instant ? 0 : 140, ease: 'Back.Out' });
    const g = this.outline;
    if (!g) return;
    const open = barrios[i].abierto;
    g.clear();
    const ox = c.x - 8;
    const oy = this.baseY - 12 - 8;
    const ow = SW * S + 16;
    const oh = SH * S + 16;
    g.fillStyle(open ? 0xffd54f : 0xaeb4c0, 1);
    g.fillRect(ox, oy, ow, 4).fillRect(ox, oy + oh - 4, ow, 4).fillRect(ox, oy, 4, oh).fillRect(ox + ow - 4, oy, 4, oh);
    g.fillStyle(0xffffff, 1);
    for (const [px, py] of [[ox, oy], [ox + ow - 8, oy], [ox, oy + oh - 8], [ox + ow - 8, oy + oh - 8]]) g.fillRect(px, py, 8, 8);
  }

  private pick(i: number) {
    const b = barrios[i];
    this.setFocus(i);
    if (!b.abierto) {
      const c = this.signs[i];
      const x = c.getData('x') as number;
      c.x = x;
      this.tweens.add({ targets: c, x: x + 8, duration: 50, yoyo: true, repeat: 3, onComplete: () => c.setX(x) });
      return;
    }
    this.registry.set('barrio', b.id);
    this.scene.start('deck');
  }
}
