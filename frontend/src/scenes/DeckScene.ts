import Phaser from 'phaser';
import { balance } from '../game/balance';
import { applyUpgrades, progression, setDeck, unlockAction, type Progress } from '../game/progression';
import { backdrop, panel } from './backdrop';
import { hasTexture } from './draw';
import { getProgress, setProgress } from './store';
import { COLORS } from './theme';
import { button, money, selectionReady, sharpenSelectionText } from './ui';

const SELECT_FONT = '"Press Start 2P", monospace';

/** Step 2 of "Jugar": pick the 4 actions for the deck, then go to the neighborhood map. */
export class DeckScene extends Phaser.Scene {
  private draft: string[] = [];
  private deckObjects: Phaser.GameObjects.GameObject[] = [];
  private savings!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;

  constructor() {
    super('deck');
  }

  create() {
    selectionReady(this, () => this.build());
  }

  private build() {
    const p = getProgress(this);
    this.draft = [...p.deck];
    this.deckObjects = [];
    const w = this.scale.width;
    backdrop(this, 'fondo_mazo');
    const { box: headerBox } = panel(this, 120, 24, w - 240, 96, 0xf4e7c5, 0.92);
    headerBox.setFillStyle(0xf4e7c5, 0.98);
    this.add.rectangle(132, 36, 44, 70, 0xc62828).setOrigin(0).setStrokeStyle(3, 0x10153a);
    this.add.text(154, 70, '02', { fontFamily: SELECT_FONT, fontSize: '12px', color: '#ffffff' }).setOrigin(0.5);
    this.add.text(194, 43, 'ARMÁ TU MAZO', { fontFamily: SELECT_FONT, fontSize: '21px', color: '#10153a' });
    this.add.text(194, 74, `ELEGÍ ${balance.deckSize} CARTAS · TECLAS 1 A ${balance.deckSize}`, { fontFamily: SELECT_FONT, fontSize: '8px', color: '#526078' });
    this.add.text(194, 94, 'CARTAS PERMANENTES · PAGÁS CADA USO', { fontFamily: SELECT_FONT, fontSize: '10px', color: '#35415d' });
    this.savings = this.add.text(w - 144, 44, money(progression.currency.symbol, p.pesos), { fontFamily: SELECT_FONT, fontSize: '17px', color: '#c62828', stroke: '#ffffff', strokeThickness: 2 }).setOrigin(1, 0);
    this.add.text(w - 144, 76, 'AHORROS', { fontFamily: SELECT_FONT, fontSize: '8px', color: '#526078' }).setOrigin(1, 0);
    this.drawDeck(p);
    this.message = this.add.text(120, 616, '', { fontFamily: SELECT_FONT, fontSize: '10px', color: COLORS.good });
    button(this, 120, 644, 220, 48, '←  BARRIOS', () => this.scene.start('barrio'), { fontSize: 9, fontFamily: SELECT_FONT });
    button(this, w - 440, 636, 320, 60, 'IR AL MAPA DEL BARRIO  →', () => this.next(), { fill: 0xc62828, fontSize: 9, fontFamily: SELECT_FONT });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('barrio'));
    this.input.keyboard?.on('keydown-ENTER', () => this.next());
    sharpenSelectionText(this);
  }

  private drawDeck(p: Progress) {
    this.deckObjects.forEach((o) => o.destroy());
    this.deckObjects = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.deckObjects.push(o), o);
    const upgraded = applyUpgrades(balance, p);
    Object.keys(balance.actions).forEach((id, i) => {
      const a = upgraded.actions[id];
      const x = 120 + (i % 3) * 350;
      const y = 140 + Math.floor(i / 3) * 186;
      const unlocked = p.unlockedActions.includes(id);
      const slot = this.draft.indexOf(id);
      const selected = slot >= 0;
      const accent = selected ? COLORS.river : 0x4a5262;
      const { outer, box } = panel(this, x, y, 330, 166, accent, 0.96);
      keep(outer);
      keep(box);
      if (selected) box.setFillStyle(0x3a1d20, 0.94).setStrokeStyle(4, accent);
      keep(this.add.rectangle(x, y, 8, 166, selected ? 0xc62828 : unlocked ? 0x62cbd0 : 0x4a5262).setOrigin(0));
      const icon = `accion_${id}`;
      const hasIcon = hasTexture(this, icon);
      if (hasIcon) {
        keep(this.add.circle(x + 54, y + 108, 38, 0x05060a, 0.8));
        keep(this.add.image(x + 54, y + 108, icon).setDisplaySize(68, 68).setAlpha(unlocked ? 1 : 0.65));
      }
      const tx = hasIcon ? x + 104 : x + 18;
      keep(
        this.add
          .text(x + 20, y + 16, a.name.toUpperCase(), { fontFamily: SELECT_FONT, fontSize: '12px', color: '#fff9e9', lineSpacing: 5, wordWrap: { width: selected ? 258 : 292 } }),
      );
      if (selected) {
        keep(this.add.rectangle(x + 330 - 40, y + 10, 30, 30, COLORS.river).setOrigin(0).setStrokeStyle(2, 0xffffff));
        keep(this.add.text(x + 330 - 25, y + 25, String(slot + 1), { fontFamily: SELECT_FONT, fontSize: '12px', color: COLORS.text }).setOrigin(0.5));
      }
      const best = Object.entries(balance.coefficients[id]).sort((q, r) => r[1] - q[1])[0];
      const info = unlocked
        ? `NV ${p.actionLevels[id] ?? 1} · USO $${a.cost}\nRECARGA ${(a.cooldownMs / 1000).toFixed(1)} S\nEFICAZ: ${balance.defenders[best[0] as keyof typeof balance.defenders].name.toUpperCase()}`
        : `COMPRA PERMANENTE\nUSO $${a.cost} EN PARTIDA`;
      keep(this.add.text(tx, y + 76, info, { fontFamily: SELECT_FONT, fontSize: '10px', color: '#e1e7f1', lineSpacing: 6, wordWrap: { width: 330 - (tx - x) - 12 } }));
      if (unlocked) {
        box.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toggle(id));
        box.on('pointerover', () => box.setStrokeStyle(4, 0x69f0ae));
        box.on('pointerout', () => box.setStrokeStyle(selected ? 4 : 3, accent));
      } else {
        const cost = progression.unlockCosts[id];
        const buy = button(this, tx, y + 124, 206, 30, `COMPRAR · $${cost}`, () => this.buy(id), { enabled: cost !== undefined && p.pesos >= cost, fontFamily: SELECT_FONT, fontSize: 10, fill: 0x8c252c });
        keep(buy.box); keep(buy.text);
      }
    });
    this.drawSlots(keep);
    sharpenSelectionText(this);
  }

  /** The bar with the deck in play order: slot N is the key N in the match. */
  private drawSlots(keep: <T extends Phaser.GameObjects.GameObject>(o: T) => T) {
    const ok = this.draft.length === balance.deckSize;
    const { outer, box } = panel(this, 120, 530, this.scale.width - 240, 82, ok ? 0x2e7d32 : 0x4a5262);
    keep(outer);
    keep(box);
    keep(this.add.text(144, 548, 'TU MAZO', { fontFamily: SELECT_FONT, fontSize: '10px', color: '#fff9e9' }));
    keep(this.add.text(144, 575, `${this.draft.length}/${balance.deckSize}`, { fontFamily: SELECT_FONT, fontSize: '13px', color: ok ? COLORS.good : COLORS.bad }));
    const slotW = 214;
    for (let i = 0; i < balance.deckSize; i++) {
      const x = 252 + i * (slotW + 10);
      const id = this.draft[i];
      keep(this.add.rectangle(x, 542, slotW, 58, id ? 0x2b1a1d : 0x11131a, 0.9).setOrigin(0).setStrokeStyle(2, id ? COLORS.river : 0x3a3f4b));
      keep(this.add.rectangle(x + 8, 556, 28, 28, id ? COLORS.river : 0x3a3f4b).setOrigin(0));
      keep(this.add.text(x + 22, 570, String(i + 1), { fontFamily: SELECT_FONT, fontSize: '10px', color: COLORS.text }).setOrigin(0.5));
      if (!id) {
        keep(this.add.text(x + 48, 570, 'VACÍO', { fontFamily: SELECT_FONT, fontSize: '9px', color: COLORS.muted }).setOrigin(0, 0.5).setAlpha(0.75));
        continue;
      }
      const icon = `accion_${id}`;
      const tx = hasTexture(this, icon) ? x + 92 : x + 48;
      if (hasTexture(this, icon)) keep(this.add.image(x + 64, 571, icon).setDisplaySize(44, 44));
      keep(this.add.text(tx, 571, balance.actions[id].name.toUpperCase(), { fontFamily: SELECT_FONT, fontSize: '8px', color: COLORS.text, wordWrap: { width: x + slotW - tx - 6 } }).setOrigin(0, 0.5));
    }
  }

  private toggle(id: string) {
    if (this.draft.includes(id)) this.draft = this.draft.filter((a) => a !== id);
    else if (this.draft.length < balance.deckSize) this.draft = [...this.draft, id];
    const p = getProgress(this);
    const next = setDeck(p, this.draft);
    if (next !== p) setProgress(this, next);
    this.drawDeck(getProgress(this));
    this.message.setText('');
  }

  private buy(id: string) {
    const { progress, result } = unlockAction(getProgress(this), id);
    if (result !== 'ok') { this.message.setText(result === 'no_money' ? 'No te alcanza para comprar esta carta.' : 'Esta carta ya es tuya.'); return; }
    setProgress(this, progress);
    this.time.delayedCall(0, () => {
      this.savings.setText(money(progression.currency.symbol, progress.pesos));
      this.drawDeck(progress);
      this.message.setText('¡Carta comprada! Podés elegirla para tu mazo.');
    });
  }

  private next() {
    if (this.draft.length !== balance.deckSize) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    this.scene.start('map');
  }
}
