import Phaser from 'phaser';
import { balance, DEFENDER_IDS } from '../game/balance';
import { allRoutes, levels } from '../game/levels';
import { isLevelUnlocked, progression, setDeck, type Progress } from '../game/progression';
import { getProgress, setProgress } from './store';
import { COLORS, DEFENDER_LOOK, FONT } from './theme';
import { button, money } from './ui';

/** Level select + deck builder. Levels open in order; actions are bought in the shop. */
export class MenuScene extends Phaser.Scene {
  private draft: string[] = [];
  private deckObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('menu');
  }

  create() {
    const p = getProgress(this);
    this.draft = [...p.deck];
    this.deckObjects = [];
    const w = this.scale.width;
    const cur = progression.currency;

    this.add.text(w / 2, 46, 'El Bondi', { fontFamily: FONT, fontSize: '52px', color: COLORS.text, fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(w / 2, 92, '(con vos a todas partes)', { fontFamily: FONT, fontSize: '18px', color: COLORS.muted }).setOrigin(0.5);

    this.add.text(w - 80, 30, money(cur.symbol, p.dollars), { fontFamily: FONT, fontSize: '26px', color: COLORS.gold, fontStyle: 'bold' }).setOrigin(1, 0);
    this.add.text(w - 80, 62, cur.name, { fontFamily: FONT, fontSize: '13px', color: COLORS.muted }).setOrigin(1, 0);
    button(this, w - 300, 90, 220, 44, '🔧 Taller del bondi (T)', () => this.scene.start('shop'), { fill: 0x3d2b2b });
    this.input.keyboard?.on('keydown-T', () => this.scene.start('shop'));

    this.add.text(80, 150, '1. Armá tu mazo', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    this.drawDeck(p);

    this.add.text(80, 400, '2. Elegí el nivel', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    levels.forEach((level, i) => {
      const x = 80 + i * 380;
      const open = isLevelUnlocked(p, i);
      const cleared = p.clearedLevels.includes(level.id);
      const card = this.add
        .rectangle(x, 440, 350, 130, open ? 0x2b303b : 0x23262d)
        .setOrigin(0)
        .setStrokeStyle(2, cleared ? 0x66bb6a : 0x4a5262);
      const alpha = open ? 1 : 0.45;
      this.add.text(x + 16, 454, level.name, { fontFamily: FONT, fontSize: '20px', color: COLORS.text, fontStyle: 'bold' }).setAlpha(alpha);
      this.add.text(x + 16, 486, level.description, { fontFamily: FONT, fontSize: '14px', color: COLORS.muted, wordWrap: { width: 320 } }).setAlpha(alpha);
      const status = !open
        ? '🔒 Ganá el nivel anterior'
        : cleared
          ? '✔ Ganado'
          : `Primera victoria: +${money(cur.symbol, progression.payout.firstClearBonus[i])}`;
      this.add.text(x + 16, 536, `${level.defenders.length} defensores · ${allRoutes(level).length} rutas`, { fontFamily: FONT, fontSize: '13px', color: COLORS.gold }).setAlpha(alpha);
      this.add.text(x + 16, 552, status, { fontFamily: FONT, fontSize: '13px', color: cleared ? COLORS.good : COLORS.muted });
      if (!open) return;
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setStrokeStyle(2, 0xffffff));
      card.on('pointerout', () => card.setStrokeStyle(2, cleared ? 0x66bb6a : 0x4a5262));
      card.on('pointerdown', () => this.start(i));
    });

    this.add.text(80, 610, 'Defensores:', { fontFamily: FONT, fontSize: '14px', color: COLORS.muted });
    DEFENDER_IDS.forEach((id, i) => {
      const look = DEFENDER_LOOK[id];
      const x = 180 + i * 210;
      this.add.circle(x, 620, look.radius, look.color).setStrokeStyle(2, 0xffffff);
      this.add.text(x, 620, look.label, { fontFamily: FONT, fontSize: '11px', color: '#fff' }).setOrigin(0.5);
      this.add.text(x + 20, 612, balance.defenders[id].name, { fontFamily: FONT, fontSize: '14px', color: COLORS.text });
    });
    this.add
      .text(w / 2, 690, 'En la partida: 1-4 acciones · click en la flecha para elegir rama · D debug · F velocidad x2 · P pausa', {
        fontFamily: FONT,
        fontSize: '13px',
        color: COLORS.muted,
      })
      .setOrigin(0.5);
  }

  private drawDeck(p: Progress) {
    this.deckObjects.forEach((o) => o.destroy());
    this.deckObjects = [];
    Object.keys(balance.actions).forEach((id, i) => {
      const a = balance.actions[id];
      const x = 80 + (i % 3) * 380;
      const y = 190 + Math.floor(i / 3) * 90;
      const unlocked = p.unlockedActions.includes(id);
      const selected = this.draft.includes(id);
      const box = this.add
        .rectangle(x, y, 350, 76, selected ? 0x3d2b2b : unlocked ? 0x2b303b : 0x23262d)
        .setOrigin(0)
        .setStrokeStyle(2, selected ? COLORS.river : 0x4a5262);
      const lvl = p.actionLevels[id];
      const title = this.add
        .text(x + 14, y + 10, `${selected ? '✔ ' : unlocked ? '' : '🔒 '}${a.name}${unlocked ? `  · nv ${lvl}` : ''}`, {
          fontFamily: FONT,
          fontSize: '16px',
          color: COLORS.text,
        })
        .setAlpha(unlocked ? 1 : 0.5);
      const best = Object.entries(balance.coefficients[id]).sort((q, r) => r[1] - q[1])[0];
      const info = this.add
        .text(
          x + 14,
          y + 38,
          unlocked
            ? `fuerte vs ${balance.defenders[best[0] as keyof typeof balance.defenders].name}`
            : `Se desbloquea en el taller: ${money(progression.currency.symbol, progression.unlockCosts[id])}`,
          { fontFamily: FONT, fontSize: '13px', color: COLORS.muted },
        )
        .setAlpha(unlocked ? 1 : 0.7);
      if (unlocked) box.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toggle(id));
      this.deckObjects.push(box, title, info);
    });
    const ok = this.draft.length === balance.deckSize;
    this.deckObjects.push(
      this.add.text(290, 154, `(${this.draft.length}/${balance.deckSize})`, { fontFamily: FONT, fontSize: '18px', color: ok ? COLORS.good : COLORS.bad }),
    );
  }

  private toggle(id: string) {
    if (this.draft.includes(id)) this.draft = this.draft.filter((a) => a !== id);
    else if (this.draft.length < balance.deckSize) this.draft = [...this.draft, id];
    const p = getProgress(this);
    const next = setDeck(p, this.draft);
    if (next !== p) setProgress(this, next);
    this.drawDeck(getProgress(this));
  }

  private start(levelIndex: number) {
    if (this.draft.length !== balance.deckSize) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    this.scene.start('game', { levelIndex, deck: this.draft });
  }
}
