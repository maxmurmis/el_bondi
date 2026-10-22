import type Phaser from 'phaser';
import type { PassiveMode } from '../game/passive';
import { FONT } from './theme';

const EVERY_MS = 450;

/** Makes the chosen passive visible on the bus: green "+" while repairing, a speed trail while accelerating. */
export function passiveFx(scene: Phaser.Scene) {
  let leftMs = 0;
  return (mode: PassiveMode, x: number, y: number, depth: number, deltaMs: number, hurt: boolean) => {
    leftMs -= deltaMs;
    if (leftMs > 0 || mode === 'shoot') return;
    leftMs = EVERY_MS;
    if (mode === 'repair') {
      if (!hurt) return;
      const t = scene.add.text(x + (Math.random() - 0.5) * 50, y - 60, '+', { fontFamily: FONT, fontSize: '22px', color: '#7dff9a', fontStyle: 'bold', stroke: '#0b3b1a', strokeThickness: 4 }).setOrigin(0.5).setDepth(depth);
      scene.tweens.add({ targets: t, y: y - 105, alpha: 0, duration: 900, onComplete: () => t.destroy() });
      return;
    }
    for (let i = 0; i < 3; i++) {
      const line = scene.add.rectangle(x + (Math.random() - 0.5) * 60, y - 20 - i * 14, 34, 4, 0xffffff, 0.75).setDepth(depth - 1);
      scene.tweens.add({ targets: line, scaleX: 0.2, alpha: 0, duration: 380, onComplete: () => line.destroy() });
    }
  };
}
