import Phaser from 'phaser';
import './style.css';
import { balance } from './game/balance';
import { levels } from './game/levels';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { COLORS } from './scenes/theme';

const params = new URLSearchParams(window.location.search);

/** Dev shortcuts: ?nivel=N jumps into level N (1-based); ?demo lets the greedy bot play. */
class Router extends Phaser.Scene {
  constructor() {
    super('router');
  }

  create() {
    this.registry.set('demo', params.has('demo'));
    const nivel = Number(params.get('nivel'));
    if (nivel >= 1 && nivel <= levels.length) {
      this.scene.start('game', { levelIndex: nivel - 1, deck: balance.defaultDeck });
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
  scene: [Router, MenuScene, GameScene],
});

// Dev only: lets local tooling inspect the running game.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
