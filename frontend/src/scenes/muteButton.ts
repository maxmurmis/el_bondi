import Phaser from 'phaser';
import { music } from '../audio/cumbia';
import { getSettings, setSettings } from './store';
import { DEPTH } from './theme';

/** Round speaker button that mutes or unmutes the music. Also toggles with the S key. */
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
  return bg;
}
