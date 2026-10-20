import Phaser from 'phaser';
import { balance } from '../game/balance';
import { applyUpgrades, progression, setDeck, type Progress } from '../game/progression';
import { hasTexture } from './draw';
import { getProgress, setProgress } from './store';
import { COLORS, FONT } from './theme';
import { button, money } from './ui';

/** Step 2 of "Jugar": pick the 4 actions for the deck, then go to the neighborhood map. */
export class DeckScene extends Phaser.Scene {
  private draft: string[] = [];
  private deckObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('deck');
  }

  create() {
    const p = getProgress(this);
    this.draft = [...p.deck];
    this.deckObjects = [];
    const w = this.scale.width;
    this.add.text(80, 50, 'Armá tu mazo', { fontFamily: FONT, fontSize: '40px', color: COLORS.text, fontStyle: 'bold' });
    this.add.text(80, 102, `Elegí ${balance.deckSize} acciones. En la partida se usan con las teclas 1 a ${balance.deckSize}.`, { fontFamily: FONT, fontSize: '16px', color: COLORS.muted });
    this.add.text(w - 80, 56, money(progression.currency.symbol, p.pesos), { fontFamily: FONT, fontSize: '26px', color: COLORS.gold, fontStyle: 'bold' }).setOrigin(1, 0);
    this.drawDeck(p);
    button(this, 80, 640, 200, 44, '← Barrios (Esc)', () => this.scene.start('barrio'));
    button(this, w - 380, 630, 300, 56, 'Ir al mapa del barrio →', () => this.next(), { fill: 0xc62828, fontSize: 18 });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('barrio'));
    this.input.keyboard?.on('keydown-ENTER', () => this.next());
  }

  private drawDeck(p: Progress) {
    this.deckObjects.forEach((o) => o.destroy());
    this.deckObjects = [];
    const upgraded = applyUpgrades(balance, p);
    Object.keys(balance.actions).forEach((id, i) => {
      const a = upgraded.actions[id];
      const x = 80 + (i % 3) * 380;
      const y = 160 + Math.floor(i / 3) * 200;
      const unlocked = p.unlockedActions.includes(id);
      const selected = this.draft.includes(id);
      const box = this.add
        .rectangle(x, y, 350, 180, selected ? 0x3d2b2b : unlocked ? 0x2b303b : 0x23262d)
        .setOrigin(0)
        .setStrokeStyle(3, selected ? COLORS.river : 0x4a5262);
      this.deckObjects.push(box);
      const icon = `accion_${id}`;
      if (hasTexture(this, icon)) this.deckObjects.push(this.add.image(x + 50, y + 60, icon).setDisplaySize(72, 72).setAlpha(unlocked ? 1 : 0.4));
      const tx = hasTexture(this, icon) ? x + 100 : x + 16;
      this.deckObjects.push(
        this.add
          .text(tx, y + 18, `${selected ? '✔ ' : unlocked ? '' : '🔒 '}${a.name}`, { fontFamily: FONT, fontSize: '18px', color: COLORS.text, fontStyle: 'bold', wordWrap: { width: 340 - (tx - x) } })
          .setAlpha(unlocked ? 1 : 0.5),
      );
      const best = Object.entries(balance.coefficients[id]).sort((q, r) => r[1] - q[1])[0];
      const info = unlocked
        ? `Nivel ${p.actionLevels[id]}\nCuesta $${a.cost} · recarga ${(a.cooldownMs / 1000).toFixed(1)} s\nFuerte contra: ${balance.defenders[best[0] as keyof typeof balance.defenders].name}`
        : `Se desbloquea en el Taller del bondi\n${money(progression.currency.symbol, progression.unlockCosts[id])}`;
      this.deckObjects.push(this.add.text(tx, y + 76, info, { fontFamily: FONT, fontSize: '14px', color: COLORS.muted, lineSpacing: 4 }));
      if (unlocked) box.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toggle(id));
    });
    const ok = this.draft.length === balance.deckSize;
    this.deckObjects.push(this.add.text(420, 60, `${this.draft.length}/${balance.deckSize}`, { fontFamily: FONT, fontSize: '28px', color: ok ? COLORS.good : COLORS.bad, fontStyle: 'bold' }));
  }

  private toggle(id: string) {
    if (this.draft.includes(id)) this.draft = this.draft.filter((a) => a !== id);
    else if (this.draft.length < balance.deckSize) this.draft = [...this.draft, id];
    const p = getProgress(this);
    const next = setDeck(p, this.draft);
    if (next !== p) setProgress(this, next);
    this.drawDeck(getProgress(this));
  }

  private next() {
    if (this.draft.length !== balance.deckSize) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    this.scene.start('map');
  }
}
