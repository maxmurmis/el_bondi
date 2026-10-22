import Phaser from 'phaser';
import { levels } from '../game/levels';
import { balance } from '../game/balance';
import { isLevelUnlocked, progression } from '../game/progression';
import { drawHouse, drawMiniBus, drawStadium, hasTexture, sprite } from './draw';
import { getProgress, getTeam } from './store';
import { teamTexture } from './teamPaint';
import { COLORS, FONT } from './theme';
import { muteButton } from './muteButton';
import { button, money } from './ui';

/** Step 3 of "Jugar": the neighborhood map. The bus sits on the selected level. The shop lives here. */
export class MapScene extends Phaser.Scene {
  private selected = 0;
  private bus!: Phaser.GameObjects.Container;
  private info!: Phaser.GameObjects.Text;
  private moveTween: Phaser.Tweens.Tween | null = null;
  private playBtn: { box: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text } | null = null;

  constructor() {
    super('map');
  }

  create() {
    const p = getProgress(this);
    const w = this.scale.width;
    const h = this.scale.height;
    this.drawBackground(w, h);

    // The illustrated map already has streets; only draw fallback roads without it.
    if (!hasTexture(this, 'mapa_barrio')) {
      const road = this.add.graphics();
      road.lineStyle(14, 0x5d4037, 0.85);
      for (let i = 1; i < levels.length; i++) road.lineBetween(levels[i - 1].map.x, levels[i - 1].map.y, levels[i].map.x, levels[i].map.y);
      road.lineStyle(3, 0xfff59d, 0.9);
      for (let i = 1; i < levels.length; i++) dashed(road, levels[i - 1].map, levels[i].map);
    }

    levels.forEach((level, i) => {
      const open = isLevelUnlocked(p, i);
      const cleared = p.clearedLevels.includes(level.id);
      const { x, y } = level.map;
      if (level.mode === 'boss') {
        this.add.circle(x, y, 37, 0x172c50, 0.85).setStrokeStyle(3, 0xffd54f);
        this.add.text(x, y + 65, 'BOSS', { fontFamily: FONT, fontSize: '16px', color: '#ffdf75', fontStyle: 'bold', stroke: '#172338', strokeThickness: 4 }).setOrigin(0.5);
      }
      const pin = this.add.circle(x, y, 26, cleared ? 0x2e7d32 : open ? 0xc62828 : 0x616161).setStrokeStyle(4, 0xffffff);
      this.add.text(x, y, cleared ? '✔' : open ? String(i + 1) : '🔒', { fontFamily: FONT, fontSize: '22px', color: '#fff', fontStyle: 'bold' }).setOrigin(0.5);
      this.add.text(x, y + 40, level.name.replace(/^Nivel \d · /, ''), { fontFamily: FONT, fontSize: '18px', color: '#fff', fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
      pin.setInteractive({ useHandCursor: true }).on('pointerdown', () => (this.selected === i && open ? this.play() : this.select(i)));
    });

    this.bus = this.add.container(0, 0);
    if (hasTexture(this, 'bondi_se')) {
      const img = sprite(this, 'bondi_se', 0, 0);
      img.setTexture(teamTexture(this, 'bondi_se', getTeam(this).colores) ?? 'bondi_se');
      img.setScale(80 / img.frame.height);
      this.bus.add(img);
    } else {
      const g = this.add.graphics();
      drawMiniBus(g, 0, 0);
      this.bus.add(g);
    }
    this.tweens.add({ targets: this.bus, scaleY: 0.94, yoyo: true, repeat: -1, duration: 260, ease: 'Sine.easeInOut' });

    this.add.rectangle(0, 0, w, 60, 0x000000, 0.55).setOrigin(0);
    this.add.text(24, 14, 'La Boca', { fontFamily: FONT, fontSize: '26px', color: COLORS.text, fontStyle: 'bold' });
    muteButton(this, w - 32, 30);
    this.add.text(w - 64, 14, money(progression.currency.symbol, p.pesos), { fontFamily: FONT, fontSize: '26px', color: COLORS.gold, fontStyle: 'bold' }).setOrigin(1, 0);
    this.add.rectangle(0, h - 110, w, 110, 0x000000, 0.6).setOrigin(0);
    this.info = this.add.text(24, h - 98, '', { fontFamily: FONT, fontSize: '17px', color: COLORS.text, lineSpacing: 6 });

    button(this, w - 650, h - 86, 200, 60, '🔧 Taller (T)', () => this.scene.start('shop'), { fill: 0x3d2b2b, fontSize: 18 });
    button(this, w - 440, h - 86, 180, 60, '🃏 Mazo (M)', () => this.scene.start('deck'), { fontSize: 18 });
    this.playBtn = button(this, w - 244, h - 86, 220, 60, '¡Arrancar! (Enter)', () => this.play(), { fill: 0xc62828, fontSize: 19 });

    const kb = this.input.keyboard!;
    kb.on('keydown-T', () => this.scene.start('shop'));
    kb.on('keydown-M', () => this.scene.start('deck'));
    kb.on('keydown-ESC', () => this.scene.start('menu'));
    kb.on('keydown-ENTER', () => this.play());
    kb.on('keydown-RIGHT', () => this.select(Math.min(levels.length - 1, this.selected + 1)));
    kb.on('keydown-LEFT', () => this.select(Math.max(0, this.selected - 1)));

    const last = (this.registry.get('mapSelected') as number | undefined) ?? highestOpen(p);
    this.selected = Math.max(0, Math.min(levels.length - 1, last));
    this.bus.setPosition(levels[this.selected].map.x, levels[this.selected].map.y - 30);
    this.select(this.selected);
  }

  private drawBackground(w: number, h: number) {
    if (hasTexture(this, 'mapa_barrio')) {
      this.add.image(0, 0, 'mapa_barrio').setOrigin(0);
      return;
    }
    this.add.rectangle(0, 0, w, h, 0x9ccc65).setOrigin(0);
    const g = this.add.graphics();
    // Riachuelo along the bottom, with a bridge silhouette.
    g.fillStyle(0x4e7f8f, 1).fillPoints([new Phaser.Math.Vector2(0, h - 170), new Phaser.Math.Vector2(w, h - 260), new Phaser.Math.Vector2(w, h), new Phaser.Math.Vector2(0, h)], true);
    g.lineStyle(6, 0x37474f, 1).strokeRect(60, h - 300, 120, 120).lineBetween(60, h - 300, 180, h - 180).lineBetween(180, h - 300, 60, h - 180);
    g.lineStyle(10, 0xbdbdbd, 0.9);
    for (let x = -100; x < w + 100; x += 170) g.lineBetween(x, 60, x + 260, h);
    for (let y = 40; y < h; y += 120) g.lineBetween(0, y + 120, w, y - 60);
    for (let y = 120; y < h - 150; y += 70) {
      for (let x = 30; x < w; x += 95) {
        const hx = x + (Math.floor(y / 70) % 2) * 40;
        const seed = Math.floor(hx * 13 + y * 7) % 97;
        if (seed % 4 === 0) continue;
        if (levels.some((l) => Math.hypot(l.map.x - hx, l.map.y - y) < 110)) continue;
        if (onRoad(hx, y)) continue;
        if (hx > 880 && y < 340) continue;
        drawHouse(g, hx, y, seed);
      }
    }
    drawStadium(g, 1060, 200);
    this.add.text(w / 2, h - 150, 'Riachuelo', { fontFamily: FONT, fontSize: '18px', color: '#e0f7fa', fontStyle: 'italic' }).setOrigin(0.5).setAngle(-4);
  }

  private select(i: number) {
    this.selected = i;
    this.registry.set('mapSelected', i);
    const p = getProgress(this);
    const level = levels[i];
    const open = isLevelUnlocked(p, i);
    const cleared = p.clearedLevels.includes(level.id);
    this.moveTween?.stop();
    this.moveTween = this.tweens.add({ targets: this.bus, x: level.map.x, y: level.map.y - 30, duration: 450, ease: 'Sine.easeInOut' });
    const status = !open
      ? '🔒 Bloqueado: ganá el nivel anterior'
      : cleared
        ? '✔ Ganado. Volvé cuando quieras para juntar más plata.'
        : `Primera victoria: +${money(progression.currency.symbol, progression.payout.firstClearBonus[i])}`;
    const deckReady = p.deck.length === balance.deckSize;
    this.info.setText(`${level.name}\n${level.description}\n${status}${deckReady ? '' : '\n🃏 Sin cartas cargadas: pasá por el Taller y armá el mazo.'}`);
    if (this.playBtn) {
      this.playBtn.box.setAlpha(open && deckReady ? 1 : 0.4);
      this.playBtn.text.setAlpha(open && deckReady ? 1 : 0.4);
    }
  }

  private play() {
    const p = getProgress(this);
    if (!isLevelUnlocked(p, this.selected)) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    if (p.deck.length !== balance.deckSize) {
      this.scene.start('shop');
      return;
    }
    this.scene.start(levels[this.selected].mode === 'boss' ? 'boss' : 'game', { levelIndex: this.selected, deck: p.deck });
  }
}

/** True if (x, y) is close to the road that links the level pins. */
function onRoad(x: number, y: number) {
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1].map;
    const b = levels[i].map;
    const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
    if (Math.hypot(x - (a.x + t * (b.x - a.x)), y - (a.y + t * (b.y - a.y))) < 55) return true;
  }
  return false;
}

function highestOpen(p: ReturnType<typeof getProgress>) {
  let i = 0;
  while (i + 1 < levels.length && isLevelUnlocked(p, i + 1)) i++;
  return i;
}

function dashed(g: Phaser.GameObjects.Graphics, a: { x: number; y: number }, b: { x: number; y: number }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  for (let t = 0; t < len; t += 22) {
    const t2 = Math.min(len, t + 11);
    g.lineBetween(a.x + ((b.x - a.x) * t) / len, a.y + ((b.y - a.y) * t) / len, a.x + ((b.x - a.x) * t2) / len, a.y + ((b.y - a.y) * t2) / len);
  }
}
