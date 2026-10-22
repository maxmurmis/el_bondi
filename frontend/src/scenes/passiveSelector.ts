import type Phaser from 'phaser';
import { PASSIVE_MODES, passiveDescription, type PassiveMode } from '../game/passive';
import { FONT } from './theme';

/** Same explicit three-way choice in street levels and the boss arena. */
export function passiveSelector(scene: Phaser.Scene, x: number, y: number, depth: number, get: () => PassiveMode, select: (mode: PassiveMode) => void) {
  const title = scene.add.text(x, y - 18, 'PASIVA · elegí una', { fontFamily: FONT, fontSize: '12px', color: '#ffe19a', stroke: '#142137', strokeThickness: 3 }).setScrollFactor(0).setDepth(depth);
  const buttons = PASSIVE_MODES.map(({ id, label }, i) => {
    const box = scene.add.rectangle(x + i * 109, y, 103, 32, 0x172338, 0.96).setOrigin(0).setScrollFactor(0).setDepth(depth).setInteractive({ useHandCursor: true });
    const text = scene.add.text(box.x + 51, y + 16, label, { fontFamily: FONT, fontSize: '14px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(depth + 1);
    box.on('pointerdown', () => { select(id); render(); });
    return { id, box, text };
  });
  const desc = scene.add.text(x, y + 38, '', { fontFamily: FONT, fontSize: '12px', color: '#ffe19a', stroke: '#142137', strokeThickness: 3 }).setScrollFactor(0).setDepth(depth);
  const render = () => { desc.setText(passiveDescription(get())); for (const b of buttons) { const active = b.id === get(); b.box.setFillStyle(active ? 0x396744 : 0x172338).setStrokeStyle(active ? 3 : 1, active ? 0xffdb75 : 0x6f7b8d); } };
  render();
  return { title, render };
}
