import Phaser from 'phaser';
import { barrios, hexColor, type Barrio } from '../game/barrios';
import { hasTexture } from './draw';
import { COLORS, FONT } from './theme';
import { muteButton } from './muteButton';
import { button } from './ui';

/** Step 1 of "Jugar": pick the neighborhood. Only open ones go on to the deck. */
export class BarrioScene extends Phaser.Scene {
  constructor() {
    super('barrio');
  }

  create() {
    const w = this.scale.width;
    this.add.rectangle(0, 0, w, this.scale.height, 0x1e2128).setOrigin(0);
    this.add.text(w / 2, 60, 'Elegí el barrio a atravesar', { fontFamily: FONT, fontSize: '40px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);
    muteButton(this, w - 32, 32);

    const cw = 270;
    const gap = 24;
    const x0 = (w - (barrios.length * cw + (barrios.length - 1) * gap)) / 2;
    barrios.forEach((b, i) => this.card(b, x0 + i * (cw + gap), 130, cw, 440));

    button(this, 80, 640, 200, 44, '← Menú (Esc)', () => this.scene.start('menu'));
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
    this.input.keyboard?.on('keydown-ENTER', () => this.pick(barrios[0]));
  }

  private card(b: Barrio, x: number, y: number, w: number, h: number) {
    const box = this.add.rectangle(x, y, w, h, 0x2b303b).setOrigin(0).setStrokeStyle(3, b.abierto ? 0xffffff : 0x4a5262);
    const cx = x + w / 2;
    const key = `barrio_${b.id}`;
    if (hasTexture(this, key)) {
      this.add.image(cx, y + 130, key).setDisplaySize(220, 220);
    } else {
      const g = this.add.graphics();
      drawBarrioIcon(g, cx, y + 130, b);
    }
    this.add.text(cx, y + 268, b.nombre, { fontFamily: FONT, fontSize: '30px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(cx, y + 306, b.cancha, { fontFamily: FONT, fontSize: '16px', color: COLORS.muted }).setOrigin(0.5);
    this.add.text(cx, y + 336, `El bondi de ${b.visitante}\ncontra la gente de ${b.local}`, { fontFamily: FONT, fontSize: '15px', color: COLORS.text, align: 'center' }).setOrigin(0.5, 0);
    const status = this.add
      .text(cx, y + h - 34, b.abierto ? '¡Entrar!' : '🔒 Próximamente', { fontFamily: FONT, fontSize: '18px', color: b.abierto ? COLORS.gold : COLORS.muted, fontStyle: 'bold' })
      .setOrigin(0.5);
    if (!b.abierto) {
      this.add.rectangle(x, y, w, h, 0x000000, 0.45).setOrigin(0);
      status.setDepth(1);
      box.setInteractive().on('pointerdown', () => this.cameras.main.shake(150, 0.004));
      return;
    }
    box.setInteractive({ useHandCursor: true });
    box.on('pointerover', () => box.setStrokeStyle(3, 0x69f0ae));
    box.on('pointerout', () => box.setStrokeStyle(3, 0xffffff));
    box.on('pointerdown', () => this.pick(b));
  }

  private pick(b: Barrio) {
    if (!b.abierto) return;
    this.registry.set('barrio', b.id);
    this.scene.start('deck');
  }
}

/** Placeholder icon: a disc in the home club's colors with the rival's bus crossing it. */
function drawBarrioIcon(g: Phaser.GameObjects.Graphics, x: number, y: number, b: Barrio) {
  const [home, homeAccent] = b.colorLocal.map(hexColor);
  const [body, stripe] = b.colorBondi.map(hexColor);
  g.fillStyle(home, 1).fillCircle(x, y, 100);
  g.fillStyle(homeAccent, 1).fillRect(x - 100, y - 18, 200, 36);
  g.lineStyle(6, 0xffffff, 1).strokeCircle(x, y, 100);
  // Rival bus, side view, big.
  g.fillStyle(0x000000, 0.35).fillEllipse(x, y + 52, 170, 18);
  g.fillStyle(body, 1).fillRoundedRect(x - 80, y - 30, 160, 76, 10);
  g.lineStyle(12, stripe, 1).lineBetween(x - 40, y - 30, x + 10, y + 46);
  g.fillStyle(0xbbdefb, 1).fillRect(x - 70, y - 20, 140, 18);
  g.lineStyle(3, 0x000000, 0.8).strokeRoundedRect(x - 80, y - 30, 160, 76, 10);
  g.fillStyle(0x212121, 1).fillCircle(x - 48, y + 46, 13).fillCircle(x + 48, y + 46, 13);
  g.fillStyle(0x9e9e9e, 1).fillCircle(x - 48, y + 46, 5).fillCircle(x + 48, y + 46, 5);
}
