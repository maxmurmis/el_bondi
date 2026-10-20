import Phaser from 'phaser';
import { COLORS, FONT } from './theme';
import { button } from './ui';

/** Placeholder: the achievements list is still to be designed (see docs/DECISIONES.md). */
export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super('achievements');
  }

  create() {
    const w = this.scale.width;
    this.add.text(w / 2, 80, 'Logros', { fontFamily: FONT, fontSize: '48px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(w / 2, 300, 'Próximamente.\nAcá van a aparecer las hazañas del bondi.', { fontFamily: FONT, fontSize: '24px', color: COLORS.muted, align: 'center' }).setOrigin(0.5);
    button(this, 80, 640, 200, 44, '← Volver (Esc)', () => this.scene.start('menu'));
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('menu'));
  }
}
