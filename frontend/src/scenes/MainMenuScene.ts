import Phaser from 'phaser';
import { drawHouse, hasTexture } from './draw';
import { COLORS, FONT } from './theme';
import { button } from './ui';

/** Title screen: Jugar · Opciones · Logros. */
export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    if (hasTexture(this, 'fondo_menu')) {
      this.add.image(0, 0, 'fondo_menu').setOrigin(0);
    } else {
      this.add.rectangle(0, 0, w, h, 0x87ceeb).setOrigin(0);
      const g = this.add.graphics();
      for (let i = 0; i < 16; i++) drawHouse(g, 40 + i * 82, h - 10 + (i % 2) * 6, i * 5 + 1);
    }
    if (hasTexture(this, 'logo')) {
      const logo = this.add.image(w / 2, 150, 'logo');
      logo.setScale(560 / logo.width);
    } else {
      this.add.text(w / 2, 120, 'El Bondi', { fontFamily: FONT, fontSize: '96px', color: '#ffffff', fontStyle: 'bold', stroke: '#b71c1c', strokeThickness: 12 }).setOrigin(0.5);
      this.add.text(w / 2, 200, 'con vos a todas partes', { fontFamily: FONT, fontSize: '26px', color: '#ffffff', fontStyle: 'italic', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    }
    const items: Array<[string, string]> = [
      ['Jugar', 'barrio'],
      ['Opciones', 'options'],
      ['Logros', 'achievements'],
    ];
    items.forEach(([label, scene], i) => {
      button(this, w / 2 - 160, 280 + i * 84, 320, 64, label, () => this.scene.start(scene), { fill: i === 0 ? 0xc62828 : 0x2b303b, fontSize: 26 });
    });
    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('barrio'));
    this.add.text(w / 2, 540, 'La música arranca con el primer click', { fontFamily: FONT, fontSize: '13px', color: COLORS.text }).setOrigin(0.5).setAlpha(0.8);
  }
}
