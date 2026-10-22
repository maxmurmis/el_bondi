import Phaser from 'phaser';
import { assetUrl } from '../assets';
import { ASSET_BY_KEY } from '../assetSpecs';
import { CAMINITO } from './theme';

/** Helpers that draw a real sprite when its PNG exists, or a placeholder shape when it does not. */

export function hasTexture(scene: Phaser.Scene, key: string) {
  return scene.textures.exists(key) && assetUrl(key) !== undefined;
}

/** Add an image scaled to its spec display height, anchored at its feet (`anchorY` of the spec). */
export function sprite(scene: Phaser.Scene, key: string, x: number, y: number) {
  const spec = ASSET_BY_KEY[key];
  const img = scene.add.image(x, y, key, spec?.frames ? 0 : undefined).setOrigin(0.5, spec?.anchorY ?? 1);
  const display = spec?.display;
  if (display) img.setScale(display / img.frame.height);
  return img;
}

/** Placeholder for a Caminito house: an isometric box with a colored front and a sheet roof. */
export function drawHouse(g: Phaser.GameObjects.Graphics, x: number, y: number, seed: number) {
  const w = 30;
  const h = 34 + (seed % 3) * 14;
  const left = CAMINITO[seed % CAMINITO.length];
  const right = CAMINITO[(seed + 3) % CAMINITO.length];
  g.fillStyle(left, 1).fillPoints([p(x - w, y - 15), p(x, y), p(x, y - h), p(x - w, y - h - 15)], true);
  g.fillStyle(right, 1).fillPoints([p(x, y), p(x + w, y - 15), p(x + w, y - h - 15), p(x, y - h)], true);
  g.fillStyle(0x9e9e9e, 1).fillPoints([p(x - w, y - h - 15), p(x, y - h), p(x + w, y - h - 15), p(x, y - h - 30)], true);
  g.fillStyle(0x263238, 0.8).fillRect(x - w + 8, y - h + 6, 7, 10).fillRect(x + 10, y - h + 2, 7, 10);
  g.lineStyle(1, 0x000000, 0.4).strokePoints([p(x - w, y - 15), p(x, y), p(x + w, y - 15), p(x + w, y - h - 15), p(x, y - h - 30), p(x - w, y - h - 15)], true);
}

export function drawLamp(g: Phaser.GameObjects.Graphics, x: number, y: number) {
  g.fillStyle(0x212121, 1).fillRect(x - 2, y - 46, 4, 46);
  g.fillStyle(0xffe082, 1).fillCircle(x, y - 50, 6);
}

export function drawStadium(g: Phaser.GameObjects.Graphics, x: number, y: number) {
  g.fillStyle(0x0d47a1, 1).fillEllipse(x, y - 50, 260, 140);
  g.fillStyle(0xfdd835, 1).fillEllipse(x, y - 60, 220, 110);
  g.fillStyle(0x2e7d32, 1).fillEllipse(x, y - 64, 150, 70);
  g.lineStyle(2, 0xffffff, 0.8).strokeEllipse(x, y - 64, 150, 70);
}

/** Placeholder bus seen from the side, used on the map. */
export function drawMiniBus(g: Phaser.GameObjects.Graphics, x: number, y: number) {
  g.fillStyle(0x000000, 0.3).fillEllipse(x, y + 2, 70, 12);
  g.fillStyle(0xe53935, 1).fillRoundedRect(x - 34, y - 34, 68, 30, 6);
  g.lineStyle(5, 0xffffff, 1).lineBetween(x - 20, y - 34, x + 4, y - 4);
  g.fillStyle(0xbbdefb, 1).fillRect(x - 30, y - 30, 60, 8);
  g.fillStyle(0x212121, 1).fillCircle(x - 20, y - 4, 6).fillCircle(x + 20, y - 4, 6);
}

function p(x: number, y: number) {
  return new Phaser.Math.Vector2(x, y);
}
