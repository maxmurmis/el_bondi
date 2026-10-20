import Phaser from 'phaser';
import { fondos, pickFondo } from '../game/fondos';
import { drawHouse, hasTexture } from './draw';

/**
 * Draw the menu background. The pick is random over data/fondos.json, made once per session
 * so every menu screen shows the same one. Without any PNG, a sky with placeholder houses.
 */
export function menuBackground(scene: Phaser.Scene) {
  let key = scene.registry.get('fondoMenu') as string | undefined;
  if (key === undefined) {
    key = pickFondo(fondos.menu, (k) => hasTexture(scene, k), Math.random()) ?? '';
    scene.registry.set('fondoMenu', key);
  }
  if (key) return scene.add.image(0, 0, key).setOrigin(0);
  const { width: w, height: h } = scene.scale;
  scene.add.rectangle(0, 0, w, h, 0x87ceeb).setOrigin(0);
  const g = scene.add.graphics();
  for (let i = 0; i < 16; i++) drawHouse(g, 40 + i * 82, h - 10 + (i % 2) * 6, i * 5 + 1);
  return g;
}
