import Phaser from 'phaser';
import { music } from '../audio/cumbia';
import { getSettings, setSettings } from './store';
import { DEPTH, FONT } from './theme';

/**
 * Round speaker button that mutes or unmutes the music (S key), with a next-song button
 * to its left (C key) that briefly shows the new song's name.
 */
export function muteButton(scene: Phaser.Scene, x: number, y: number) {
  const bg = scene.add.circle(x, y, 20, 0x000000, 0.6).setStrokeStyle(2, 0xffffff).setScrollFactor(0).setDepth(DEPTH.hud + 5);
  const icon = scene.add.text(x, y, '', { fontSize: '20px' }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud + 6);
  const paint = () => icon.setText(getSettings(scene).musicOn ? '🔊' : '🔇');
  const toggle = () => {
    music.unlock();
    setSettings(scene, { ...getSettings(scene), musicOn: !getSettings(scene).musicOn });
    paint();
  };
  paint();
  bg.setInteractive({ useHandCursor: true }).on('pointerdown', toggle);
  // S toggles too, except while typing in a text field.
  scene.input.keyboard?.on('keydown-S', (e: KeyboardEvent) => (e.target instanceof HTMLInputElement ? undefined : toggle()));

  const nextBg = scene.add.circle(x - 48, y, 20, 0x000000, 0.6).setStrokeStyle(2, 0xffffff).setScrollFactor(0).setDepth(DEPTH.hud + 5);
  scene.add.text(x - 48, y, '⏭', { fontSize: '18px' }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud + 6);
  const label = scene.add
    .text(x + 20, y + 30, '', { fontFamily: FONT, fontSize: '14px', color: '#ffffff', backgroundColor: '#000000aa', padding: { x: 6, y: 3 } })
    .setOrigin(1, 0)
    .setScrollFactor(0)
    .setDepth(DEPTH.hud + 6)
    .setVisible(false);
  let hide: Phaser.Time.TimerEvent | null = null;
  const next = () => {
    music.unlock();
    label.setText(`♪ ${music.next()}`).setVisible(true);
    hide?.remove();
    hide = scene.time.delayedCall(2200, () => label.setVisible(false));
  };
  nextBg.setInteractive({ useHandCursor: true }).on('pointerdown', next);
  scene.input.keyboard?.on('keydown-C', (e: KeyboardEvent) => (e.target instanceof HTMLInputElement ? undefined : next()));
  return bg;
}
