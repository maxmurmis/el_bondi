import Phaser from 'phaser';
import './style.css';
import { AchievementsScene } from './scenes/AchievementsScene';
import { BarrioScene } from './scenes/BarrioScene';
import { DeckScene } from './scenes/DeckScene';
import { BossScene } from './scenes/BossScene';
import { GameScene } from './scenes/GameScene';
import { IntroScene } from './scenes/IntroScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { MapScene } from './scenes/MapScene';
import { OptionsScene } from './scenes/OptionsScene';
import { PlayScene } from './scenes/PlayScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ShopScene } from './scenes/ShopScene';
import { COLORS } from './scenes/theme';

/*
 * Scene flow:
 *   preload ─▶ menu ─┬─ Jugar ─┬─ Nueva partida ─▶ intro ─▶ equipo y barrio ─▶ deck ─▶ map ─┬─▶ game ─▶ (end) ─▶ map
 *                    │         └─ Cargar partida (bloqueada)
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
  scene: [PreloadScene, MainMenuScene, PlayScene, IntroScene, BarrioScene, OptionsScene, AchievementsScene, DeckScene, MapScene, ShopScene, GameScene, BossScene],
});

// Dev only: lets local tooling inspect the running game.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
