import Phaser from 'phaser';
import { balance } from '../game/balance';
import {
  BUS_UPGRADE_IDS,
  buyActionLevel,
  buyBusUpgrade,
  nextActionCost,
  nextBusCost,
  progression,
  unlockAction,
  type Progress,
  type PurchaseResult,
} from '../game/progression';
import { getProgress, setProgress } from './store';
import { COLORS, FONT } from './theme';
import { button, money } from './ui';

const RESULT_TEXT: Record<PurchaseResult, string> = {
  ok: '¡Listo!',
  no_money: 'No te alcanza',
  max_level: 'Ya está al máximo',
  locked: 'Primero desbloqueala',
  already_unlocked: 'Ya la tenés',
  unknown: 'Eso no existe',
};

/** Spend savings between runs: bus upgrades, action levels and action unlocks. Opened from the map. */
export class ShopScene extends Phaser.Scene {
  constructor() {
    super('shop');
  }

  create() {
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('map'));
    this.draw();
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

    this.add.text(80, 36, 'Taller del bondi', { fontFamily: FONT, fontSize: '40px', color: COLORS.text, fontStyle: 'bold' });
    this.add.text(w - 80, 40, money(cur.symbol, p.pesos), { fontFamily: FONT, fontSize: '28px', color: COLORS.gold, fontStyle: 'bold' }).setOrigin(1, 0);
    this.add.text(w - 80, 74, 'ahorros', { fontFamily: FONT, fontSize: '13px', color: COLORS.muted }).setOrigin(1, 0);
    if (flash) this.add.text(w / 2, 92, flash, { fontFamily: FONT, fontSize: '18px', color: flash === RESULT_TEXT.ok ? COLORS.good : COLORS.bad }).setOrigin(0.5);

    this.add.text(80, 120, 'El bondi', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    BUS_UPGRADE_IDS.forEach((id, i) => {
      const up = progression.busUpgrades[id];
      const y = 160 + i * 64;
      this.row(y, up.name, up.description, p.busLevels[id], up.costs.length, nextBusCost(p, id), p, (now) => buyBusUpgrade(now, id));
    });

    this.add.text(80, 360, 'Acciones', { fontFamily: FONT, fontSize: '22px', color: COLORS.text });
    const au = progression.actionUpgrades;
    Object.keys(balance.actions).forEach((id, i) => {
      const a = balance.actions[id];
      const y = 396 + i * 44;
      const unlocked = p.unlockedActions.includes(id);
      const desc = `+${Math.round(au.powerPerLevel * 100)} % de efecto, −${Math.round(au.costReductionPerLevel * 100)} % de costo por nivel`;
      if (unlocked) {
        this.row(y, a.name, desc, p.actionLevels[id], au.maxLevel, nextActionCost(p, id), p, (now) => buyActionLevel(now, id), 1, true);
      } else {
        this.row(y, `🔒 ${a.name}`, 'Bloqueada: desbloqueala para usarla en el mazo', 0, 0, progression.unlockCosts[id], p, (now) => unlockAction(now, id), 0, true, 'Desbloquear');
      }
    });

    button(this, 80, 672, 220, 36, '← Volver al mapa (Esc)', () => this.scene.start('map'));
  }

  private row(
    y: number,
    name: string,
    description: string,
    level: number,
    maxLevel: number,
    cost: number | null,
    p: Progress,
    /** Receives the progress at click time, never the one captured when the row was drawn. */
    buy: (now: Progress) => { progress: Progress; result: PurchaseResult },
    minLevel = 0,
    compact = false,
    verb = 'Mejorar',
  ) {
    const cur = progression.currency;
    this.add.text(80, y, name, { fontFamily: FONT, fontSize: compact ? '16px' : '18px', color: COLORS.text });
    this.add.text(80, y + (compact ? 22 : 26), description, { fontFamily: FONT, fontSize: '12px', color: COLORS.muted });
    for (let i = minLevel; i < maxLevel; i++) {
      const filled = i < level;
      this.add.circle(560 + (i - minLevel) * 22, y + 14, 7, filled ? 0xffd54f : 0x3a3f4b).setStrokeStyle(1, 0xffffff);
    }
    if (maxLevel > 0) this.add.text(560 + (maxLevel - minLevel) * 22 + 8, y + 5, `nv ${level}`, { fontFamily: FONT, fontSize: '14px', color: COLORS.muted });
    const label = cost === null ? 'Máximo' : `${verb} · ${money(cur.symbol, cost)}`;
    button(
      this,
      840,
      y,
      260,
      compact ? 38 : 44,
      label,
      () => {
        const { progress, result } = buy(getProgress(this));
        if (result === 'ok') setProgress(this, progress);
        this.redraw(RESULT_TEXT[result]);
      },
      { enabled: cost !== null && p.pesos >= cost, fontSize: 14 },
    );
  }
}
