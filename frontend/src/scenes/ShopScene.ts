import Phaser from 'phaser';
import { balance } from '../game/balance';
import {
  BUS_UPGRADE_IDS,
  buyBusUpgrade,
  buyActionLevel,
  nextActionCost,
  nextBusCost,
  progression,
  type Progress,
  type PurchaseResult,
} from '../game/progression';
import { backdrop, panel } from './backdrop';
import { getProgress, setProgress } from './store';
import { COLORS } from './theme';
import { button, money, selectionReady, sharpenSelectionText } from './ui';

/** Shared visual language with the team selection screen. */
const SELECT_FONT = '"Press Start 2P", monospace';
const SHOP_NAVY = 0x10153a;
const SHOP_PAPER = 0xf4e7c5;

const RESULT_TEXT: Record<PurchaseResult, string> = {
  ok: '¡Listo!',
  no_money: 'No te alcanza',
  max_level: 'Ya está al máximo',
  locked: 'Primero desbloqueala',
  already_unlocked: 'Ya la tenés',
  unknown: 'Eso no existe',
};

/** The workshop only upgrades the bus and abilities already owned by the player. */
export class ShopScene extends Phaser.Scene {
  private tab: 'fixed' | 'special' = 'fixed';

  constructor() {
    super('shop');
  }

  init() {
    this.tab = 'fixed';
  }

  create() {
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('map'));
    selectionReady(this, () => this.draw());
  }

  /**
   * Rebuild the screen on the next frame, so the clicked button is not destroyed while it is
   * still handling the click.
   */
  private redraw(flash?: string) {
    this.time.delayedCall(0, () => this.draw(flash));
  }

  private draw(flash?: string) {
    // removeAll() only detaches: the old buttons would stay alive, invisible and clickable.
    for (const o of [...this.children.list]) o.destroy();
    const p = getProgress(this);
    const cur = progression.currency;
    const w = this.scale.width;

    backdrop(this, 'fondo_taller');
    const { box: headerBox } = panel(this, 120, 24, w - 240, 84, SHOP_PAPER, 0.92);
    headerBox.setFillStyle(SHOP_PAPER, 0.98);
    this.add.rectangle(132, 36, 44, 60, 0xffb300).setOrigin(0).setStrokeStyle(3, SHOP_NAVY);
    this.add.text(154, 65, '01', { fontFamily: SELECT_FONT, fontSize: '12px', color: '#10153a' }).setOrigin(0.5);
    this.add.text(194, 43, 'TALLER DEL BONDI', { fontFamily: SELECT_FONT, fontSize: '21px', color: '#10153a' });
    this.add.text(194, 73, 'PREPARÁ EL EQUIPO ANTES DE SALIR', { fontFamily: SELECT_FONT, fontSize: '8px', color: '#526078' });
    this.add.text(w - 144, 39, money(cur.symbol, p.pesos), { fontFamily: SELECT_FONT, fontSize: '17px', color: '#c62828', stroke: '#ffffff', strokeThickness: 2 }).setOrigin(1, 0);
    this.add.text(w - 144, 70, 'AHORROS', { fontFamily: SELECT_FONT, fontSize: '8px', color: '#526078' }).setOrigin(1, 0);
    if (flash) this.add.text(w / 2 + 100, 91, flash, { fontFamily: SELECT_FONT, fontSize: '9px', color: flash === RESULT_TEXT.ok ? COLORS.good : COLORS.bad, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);

    const tabs = [['fixed', 'Bondi · mejoras fijas'], ['special', 'Mejorar especiales']] as const;
    tabs.forEach(([id, label], i) => button(this, 120 + i * 528, 125, 512, 43, `${String(i + 1).padStart(2, '0')}  ${label.toUpperCase()}`, () => { this.tab = id; this.redraw(); }, { fill: this.tab === id ? 0xc62828 : 0x18233d, fontSize: 10, fontFamily: SELECT_FONT }));
    panel(this, 120, 186, w - 240, 440, 0xf4e7c5, 0.9);
    if (this.tab === 'fixed') {
    this.add.text(144, 204, '01  EQUIPO DEL BONDI', { fontFamily: SELECT_FONT, fontSize: '11px', color: '#f4e7c5' });
    this.add.text(144, 226, 'MEJORAS FIJAS · SIN LIMITE', { fontFamily: SELECT_FONT, fontSize: '8px', color: '#b8c5dd' });
    BUS_UPGRADE_IDS.forEach((id, i) => {
      const up = progression.busUpgrades[id];
      const y = 260 + i * 96;
      this.row(y, up.name, `${up.description} · costo ×${up.costMultiplier} por nivel`, p.busLevels[id], null, nextBusCost(p, id), p, (now) => buyBusUpgrade(now, id));
    });
    } else {
    this.add.text(144, 204, '02  ESPECIALES', { fontFamily: SELECT_FONT, fontSize: '11px', color: '#f4e7c5' });
    this.add.text(144, 226, 'MENOS COSTO Y RECARGA · MEJORAS PERMANENTES', { fontFamily: SELECT_FONT, fontSize: '8px', color: '#b8c5dd' });
      Object.entries(balance.actions).filter(([id]) => p.unlockedActions.includes(id)).forEach(([id, a], i) => {
        const effect = ['bajar_hinchas', 'refuerzos'].includes(id) ? 'Potencia = Ataque' : '+15 % de efecto';
        this.row(268 + i * 53, a.name, `${effect} · −6 % costo · −5 % recarga / nivel`, p.actionLevels[id] ?? 1, progression.actionUpgrades.maxLevel, nextActionCost(p, id), p, (now) => buyActionLevel(now, id), 1, true);
      });
    }

    button(this, 120, 644, 260, 48, '←  VOLVER AL MAPA', () => this.scene.start('map'), { fontSize: 9, fontFamily: SELECT_FONT });
    sharpenSelectionText(this);
  }

  private row(
    y: number,
    name: string,
    description: string,
    level: number,
    maxLevel: number | null,
    cost: number | null,
    p: Progress,
    /** Receives the progress at click time, never the one captured when the row was drawn. */
    buy: (now: Progress) => { progress: Progress; result: PurchaseResult },
    minLevel = 0,
    compact = false,
    verb = 'Mejorar',
  ) {
    const cur = progression.currency;
    const tx = 156;
    const h = compact ? 47 : 82;
    this.add.rectangle(136, y - 10, 716, h, 0x15213a, 0.94).setOrigin(0).setStrokeStyle(2, compact ? 0x536889 : 0x73a4b4);
    this.add.rectangle(136, y - 10, 7, h, compact ? 0xffb300 : 0x67d2d4).setOrigin(0);
    this.add.text(tx, y, name.toUpperCase(), { fontFamily: SELECT_FONT, fontSize: '12px', color: '#fff9e9' });
    this.add.text(tx, y + (compact ? 22 : 24), description.toUpperCase(), { fontFamily: SELECT_FONT, fontSize: compact ? '9px' : '10px', color: '#d7e0ee', lineSpacing: 4, wordWrap: { width: 678 } });
    const firstDot = maxLevel === null ? Math.max(minLevel, level - 2) : minLevel;
    const lastDot = maxLevel ?? Math.max(minLevel + 5, level + 2);
    for (let i = firstDot; i < lastDot; i++) {
      const filled = i < level;
      this.add.rectangle(640 + (i - firstDot) * 16, y + (compact ? 0 : 54), 10, 10, filled ? 0xffd54f : 0x3a3f4b).setOrigin(0).setStrokeStyle(1, 0xffffff);
    }
    if (lastDot > 0) this.add.text(648 + (lastDot - firstDot) * 16, y + (compact ? 0 : 54), `NV ${level}${maxLevel === null ? ' ∞' : ''}`, { fontFamily: SELECT_FONT, fontSize: '10px', color: '#f4e7c5' });
    const label = cost === null ? 'Máximo' : `${verb} · ${money(cur.symbol, cost)}`;
    const enabled = cost !== null && p.pesos >= cost;
    button(
      this,
      872,
      y - 1,
      264,
      compact ? 32 : 42,
      label,
      () => {
        const { progress, result } = buy(getProgress(this));
        if (result === 'ok') setProgress(this, progress);
        this.redraw(RESULT_TEXT[result]);
      },
      { enabled, fontSize: 10, fontFamily: SELECT_FONT, fill: compact ? 0x263349 : 0x8c252c },
    );
  }

}
