import Phaser from 'phaser';
import './style.css';
import { levels } from './game/levels';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { ShopScene } from './scenes/ShopScene';
import { getProgress, resetProgress, setProgress } from './scenes/store';
import { COLORS } from './scenes/theme';

const params = new URLSearchParams(window.location.search);

/**
 * Dev shortcuts: ?nivel=N jumps into level N (1-based) · ?demo lets the greedy bot play ·
 * ?reset wipes the saved progress · ?plata=N adds N dollars.
 */
class Router extends Phaser.Scene {
  constructor() {
    super('router');
  }

  create() {
    this.registry.set('demo', params.has('demo'));
    if (params.has('reset')) resetProgress();
    const plata = Number(params.get('plata'));
    if (plata > 0) {
      const p = getProgress(this);
      setProgress(this, { ...p, dollars: p.dollars + plata });
    }
    const nivel = Number(params.get('nivel'));
    if (nivel >= 1 && nivel <= levels.length) {
      this.scene.start('game', { levelIndex: nivel - 1, deck: getProgress(this).deck });
    } else {
      this.scene.start('menu');
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 1280,
  height: 720,
  backgroundColor: COLORS.background,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Router, MenuScene, ShopScene, GameScene],
});

// Dev only: lets local tooling inspect the running game.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
