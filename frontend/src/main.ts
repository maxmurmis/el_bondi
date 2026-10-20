import Phaser from 'phaser';
import './style.css';
import { AchievementsScene } from './scenes/AchievementsScene';
import { BarrioScene } from './scenes/BarrioScene';
import { DeckScene } from './scenes/DeckScene';
import { GameScene } from './scenes/GameScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { MapScene } from './scenes/MapScene';
import { OptionsScene } from './scenes/OptionsScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ShopScene } from './scenes/ShopScene';
import { COLORS } from './scenes/theme';

/*
 * Scene flow:
 *   preload ─▶ menu ─┬─ Jugar ───▶ equipo y barrio ─▶ deck ─▶ map ─┬─▶ game ─▶ (end) ─▶ map
 *                    │                                    └─▶ shop ─▶ map
 *                    ├─ Opciones ─▶ options
 *                    └─ Logros ───▶ achievements
 */
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 1280,
  height: 720,
  backgroundColor: COLORS.background,
  pixelArt: true,
  // DOM elements over the canvas: the team-name field of the barrio screen.
  dom: { createContainer: true },
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PreloadScene, MainMenuScene, BarrioScene, OptionsScene, AchievementsScene, DeckScene, MapScene, ShopScene, GameScene],
});

// Dev only: lets local tooling inspect the running game.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
