import Phaser from 'phaser';
import { hasTexture } from './draw';

/**
 * Draw a full-screen background picture with a dark veil on top, so panels and text stay
 * readable. Without the PNG, only the veil color shows (the plain dark screen).
 */
export function backdrop(scene: Phaser.Scene, key: string, veil = 0.2) {
  const { width: w, height: h } = scene.scale;
  if (hasTexture(scene, key)) scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(w, h);
  scene.add.rectangle(0, 0, w, h, 0x0d0f14, hasTexture(scene, key) ? veil : 1).setOrigin(0);
}

/** Dark translucent panel with a pixel-style double border, for groups of UI over a backdrop. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, accent = 0x4a5262, alpha = 0.74) {
  const outer = scene.add.rectangle(x - 4, y - 4, w + 8, h + 8, 0x05060a, alpha).setOrigin(0);
  const box = scene.add.rectangle(x, y, w, h, 0x1b1e26, alpha).setOrigin(0).setStrokeStyle(3, accent);
  return { outer, box };
}
