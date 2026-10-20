import Phaser from 'phaser';
import { balance, DEFENDER_IDS } from '../game/balance';
import { allRoutes, levels } from '../game/levels';
import { COLORS, DEFENDER_LOOK, FONT } from './theme';

/** Level select + deck builder. Every level is open while the prototype is being tested. */
export class MenuScene extends Phaser.Scene {
  private deck: string[] = [];

  constructor() {
    super('menu');
  }

  create() {
    this.deck = (this.registry.get('deck') as string[] | undefined) ?? [...balance.defaultDeck];
    this.deckObjects = [];
    const w = this.scale.width;

    this.add.text(w / 2, 50, 'El Bondi', { fontFamily: FONT, fontSize: '56px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(w / 2, 100, '(con vos a todas partes)', { fontFamily: FONT, fontSize: '20px', color: COLORS.muted }).setOrigin(0.5);
    this.add.text(w / 2, 130, 'Fase 1 · prototipo gris', { fontFamily: FONT, fontSize: '14px', color: COLORS.gold }).setOrigin(0.5);

    this.add.text(80, 180, '1. Armá tu mazo', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    this.drawDeck();

    this.add.text(80, 420, '2. Elegí el nivel', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    levels.forEach((level, i) => {
      const x = 80 + i * 380;
      const routes = allRoutes(level).length;
      const card = this.add.rectangle(x, 460, 350, 130, 0x2b303b).setOrigin(0).setStrokeStyle(2, 0x4a5262);
      this.add.text(x + 16, 474, level.name, { fontFamily: FONT, fontSize: '20px', color: COLORS.text, fontStyle: 'bold' });
      this.add.text(x + 16, 506, level.description, { fontFamily: FONT, fontSize: '14px', color: COLORS.muted, wordWrap: { width: 320 } });
      this.add.text(x + 16, 556, `${level.defenders.length} defensores · ${routes} rutas`, { fontFamily: FONT, fontSize: '13px', color: COLORS.gold });
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setStrokeStyle(2, 0xffffff));
      card.on('pointerout', () => card.setStrokeStyle(2, 0x4a5262));
      card.on('pointerdown', () => this.start(i));
    });

    this.add.text(80, 620, 'Defensores:', { fontFamily: FONT, fontSize: '14px', color: COLORS.muted });
    DEFENDER_IDS.forEach((id, i) => {
      const look = DEFENDER_LOOK[id];
      const x = 180 + i * 210;
      this.add.circle(x, 630, look.radius, look.color).setStrokeStyle(2, 0xffffff);
      this.add.text(x, 630, look.label, { fontFamily: FONT, fontSize: '11px', color: '#fff' }).setOrigin(0.5);
      this.add.text(x + 20, 622, balance.defenders[id].name, { fontFamily: FONT, fontSize: '14px', color: COLORS.text });
    });
    this.add
      .text(w / 2, 690, 'En la partida: 1-4 acciones · click en la flecha para elegir rama · D debug · F velocidad x2 · P pausa', {
        fontFamily: FONT,
        fontSize: '13px',
        color: COLORS.muted,
      })
      .setOrigin(0.5);
  }

  private deckObjects: Phaser.GameObjects.GameObject[] = [];

  private drawDeck() {
    this.deckObjects.forEach((o) => o.destroy());
    this.deckObjects = [];
    const ids = Object.keys(balance.actions);
    ids.forEach((id, i) => {
      const a = balance.actions[id];
      const x = 80 + (i % 3) * 380;
      const y = 220 + Math.floor(i / 3) * 90;
      const selected = this.deck.includes(id);
      const box = this.add
        .rectangle(x, y, 350, 76, selected ? 0x3d2b2b : 0x2b303b)
        .setOrigin(0)
        .setStrokeStyle(2, selected ? COLORS.river : 0x4a5262)
        .setInteractive({ useHandCursor: true });
      const title = this.add.text(x + 14, y + 10, `${selected ? '✔ ' : ''}${a.name}`, { fontFamily: FONT, fontSize: '16px', color: COLORS.text });
      const best = Object.entries(balance.coefficients[id]).sort((p, q) => q[1] - p[1])[0];
      const info = this.add.text(
        x + 14,
        y + 38,
        `$${a.cost} · recarga ${a.cooldownMs / 1000}s · fuerte vs ${balance.defenders[best[0] as keyof typeof balance.defenders].name}`,
        { fontFamily: FONT, fontSize: '13px', color: COLORS.muted },
      );
      box.on('pointerdown', () => this.toggle(id));
      this.deckObjects.push(box, title, info);
    });
    const count = this.add.text(320, 184, `(${this.deck.length}/${balance.deckSize})`, {
      fontFamily: FONT,
      fontSize: '18px',
      color: this.deck.length === balance.deckSize ? COLORS.good : COLORS.bad,
    });
    this.deckObjects.push(count);
  }

  private toggle(id: string) {
    if (this.deck.includes(id)) this.deck = this.deck.filter((a) => a !== id);
    else if (this.deck.length < balance.deckSize) this.deck = [...this.deck, id];
    this.registry.set('deck', this.deck);
    this.drawDeck();
  }

  private start(levelIndex: number) {
    if (this.deck.length !== balance.deckSize) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    this.registry.set('deck', this.deck);
    this.scene.start('game', { levelIndex, deck: this.deck });
  }
}
