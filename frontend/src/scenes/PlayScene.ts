import Phaser from 'phaser';
import { menuBackground } from './fondo';
import { COLORS, FONT } from './theme';
import { button } from './ui';

/** "Jugar": start a new game or load a saved one (loading is not built yet). */
export class PlayScene extends Phaser.Scene {
  constructor() {
    super('play');
  }

  create() {
    const w = this.scale.width;
    menuBackground(this);
    this.add.text(w / 2, 140, 'Jugar', { fontFamily: FONT, fontSize: '48px', color: COLORS.text, fontStyle: 'bold', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    button(this, w / 2 - 160, 260, 320, 64, 'Nueva partida', () => this.scene.start('intro'), { fill: 0xc62828, fontSize: 26 });
    button(this, w / 2 - 160, 344, 320, 64, '🔒 Cargar partida', () => {}, { enabled: false, fontSize: 26 });
    this.add.text(w / 2, 424, 'Próximamente', { fontFamily: FONT, fontSize: '14px', color: COLORS.text, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    button(this, 80, 640, 200, 44, '← Volver (Esc)', () => this.scene.start('menu'));
    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('intro'));
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
  }
}
