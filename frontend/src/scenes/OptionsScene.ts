import Phaser from 'phaser';
import { music } from '../audio/cumbia';
import { getSettings, setSettings } from './store';
import { COLORS, FONT } from './theme';
import { button } from './ui';

/** Volume, music on/off and next song. Changes apply and save immediately. */
export class OptionsScene extends Phaser.Scene {
  constructor() {
    super('options');
  }

  create() {
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
    this.draw();
  }

  /** Rebuild on the next frame, never inside a click handler (see ShopScene.redraw). */
  private redraw() {
    this.time.delayedCall(0, () => this.draw());
  }

  private draw() {
    // removeAll() only detaches: the old buttons would stay alive, invisible and clickable.
    for (const o of [...this.children.list]) o.destroy();
    const w = this.scale.width;
    const s = getSettings(this);
    this.add.text(w / 2, 80, 'Opciones', { fontFamily: FONT, fontSize: '48px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);

    this.add.text(280, 200, 'Volumen', { fontFamily: FONT, fontSize: '24px', color: COLORS.text });
    const barX = 480;
    const barW = 420;
    const bar = this.add.rectangle(barX, 214, barW, 16, 0x3a3f4b).setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff);
    this.add.rectangle(barX, 214, barW * s.volume, 16, 0x69f0ae).setOrigin(0, 0.5);
    this.add.circle(barX + barW * s.volume, 214, 14, 0xffffff);
    this.add.text(barX + barW + 24, 200, `${Math.round(s.volume * 100)} %`, { fontFamily: FONT, fontSize: '22px', color: COLORS.gold });
    bar.setInteractive({ useHandCursor: true, draggable: false });
    const setFromPointer = (px: number) => {
      const v = Math.round(Math.min(1, Math.max(0, (px - barX) / barW)) * 20) / 20;
      setSettings(this, { ...getSettings(this), volume: v });
      this.redraw();
    };
    bar.on('pointerdown', (ptr: Phaser.Input.Pointer) => setFromPointer(ptr.x));
    button(this, barX - 70, 196, 50, 36, '−', () => setFromPointer(barX + barW * (s.volume - 0.1)), { fontSize: 22 });
    button(this, barX + barW + 100, 196, 50, 36, '+', () => setFromPointer(barX + barW * (s.volume + 0.1)), { fontSize: 22 });

    this.add.text(280, 300, 'Música', { fontFamily: FONT, fontSize: '24px', color: COLORS.text });
    button(this, 480, 290, 200, 48, s.musicOn ? '🔊 Prendida' : '🔇 Apagada', () => {
      music.unlock();
      setSettings(this, { ...getSettings(this), musicOn: !getSettings(this).musicOn });
      this.redraw();
    }, { fill: s.musicOn ? 0x2e7d32 : 0x2b303b, fontSize: 18 });

    this.add.text(280, 390, 'Canción', { fontFamily: FONT, fontSize: '24px', color: COLORS.text });
    this.add.text(480, 394, music.songName, { fontFamily: FONT, fontSize: '22px', color: COLORS.gold });
    button(this, 800, 380, 200, 48, '⏭ Siguiente', () => {
      music.unlock();
      music.next();
      this.redraw();
    }, { fontSize: 18 });

    button(this, 80, 640, 200, 44, '← Volver (Esc)', () => this.scene.start('menu'));
  }
}
