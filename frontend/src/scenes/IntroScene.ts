import Phaser from 'phaser';
import { COLORS, FONT } from './theme';
import { button } from './ui';

const PARAGRAPHS = [
  'Volvieron los visitantes a la Argentina.',
  'Es la primera fecha y la barra rival avisó que te va a marcar la cancha.',
  'Tu equipo no puede quedar solo. Es tu turno de hacer lo necesario para llegar a acompañarlo...',
];

/** Story screen shown once when a new game starts. Paragraphs fade in; Enter or click goes on. */
export class IntroScene extends Phaser.Scene {
  constructor() {
    super('intro');
  }

  create() {
    const w = this.scale.width;
    this.add.rectangle(0, 0, w, this.scale.height, 0x000000).setOrigin(0);
    const texts = PARAGRAPHS.map((p, i) =>
      this.add
        .text(w / 2, 200 + i * 110, p, { fontFamily: FONT, fontSize: '30px', color: COLORS.text, align: 'center', wordWrap: { width: 900 } })
        .setOrigin(0.5)
        .setAlpha(0),
    );
    texts.forEach((t, i) => this.tweens.add({ targets: t, alpha: 1, duration: 900, delay: 400 + i * 1600 }));

    const next = () => this.scene.start('barrio');
    // A first click before the text is fully shown reveals it; the next one continues.
    const advance = () => {
      if (texts.some((t) => t.alpha < 1)) {
        this.tweens.killAll();
        texts.forEach((t) => t.setAlpha(1));
      } else next();
    };
    button(this, w / 2 - 120, 600, 240, 56, 'Continuar', next, { fill: 0xc62828, fontSize: 22 });
    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) advance();
    });
    this.input.keyboard?.on('keydown-ENTER', advance);
    this.input.keyboard?.on('keydown-SPACE', advance);
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('play'));
  }
}
