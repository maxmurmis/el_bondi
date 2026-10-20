import Phaser from 'phaser';
import { balance, validateBalance } from '../game/balance';
import { gridToScreen, TILE_H, TILE_W } from '../game/iso';

const COLS = 14;
const ROWS = 14;
const PATH: Array<[number, number]> = [
  [0, 6], [5, 6], [5, 3], [9, 3], [9, 8], [13, 8],
];

/** Placeholder scene: draws the isometric grid and the street to prove the scaffold works. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    const originX = this.scale.width / 2;
    const originY = 90;
    const g = this.add.graphics();

    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const { x, y } = gridToScreen(c, r, originX, originY);
        g.fillStyle((c + r) % 2 ? 0x3a3f4b : 0x434957, 1);
        g.lineStyle(1, 0x2a2e36, 1);
        const diamond = [
          new Phaser.Math.Vector2(x, y - TILE_H / 2),
          new Phaser.Math.Vector2(x + TILE_W / 2, y),
          new Phaser.Math.Vector2(x, y + TILE_H / 2),
          new Phaser.Math.Vector2(x - TILE_W / 2, y),
        ];
        g.fillPoints(diamond, true);
        g.strokePoints(diamond, true);
      }
    }

    g.lineStyle(10, 0xd9c27a, 1);
    const pts = PATH.map(([c, r]) => gridToScreen(c, r, originX, originY));
    g.strokePoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)), false);

    const start = pts[0];
    this.add.rectangle(start.x, start.y - 10, 40, 20, 0xe53935).setStrokeStyle(2, 0xffffff);

    this.add.text(16, 12, 'El Bondi (con vos a todas partes)', { fontSize: '22px', color: '#ffffff' });
    const problems = validateBalance(balance);
    const status = problems.length ? `balance.json: ${problems.join(', ')}` : 'Fase 0 · scaffold OK · balance.json válido';
    this.add.text(16, 42, status, { fontSize: '14px', color: problems.length ? '#ff8a80' : '#b9f6ca' });
  }
}
