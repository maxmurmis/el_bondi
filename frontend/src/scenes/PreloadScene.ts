import Phaser from 'phaser';
import { presentAssets } from '../assets';
import { assetUrl } from '../assets';
import { music } from '../audio/cumbia';
import { levels } from '../game/levels';
import { getProgress, getSettings, resetProgress, setProgress } from './store';
import { COLORS, FONT } from './theme';

/**
 * Loads the art that exists, applies settings, then routes.
 * Dev shortcuts: ?nivel=N jumps into level N · ?demo lets the bot play · ?reset wipes progress ·
 * ?plata=N adds N pesos · ?escena=<key> opens a scene.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('preload');
  }

  preload() {
    const text = this.add.text(this.scale.width / 2, this.scale.height / 2, 'Cargando el bondi…', { fontFamily: FONT, fontSize: '22px', color: COLORS.text }).setOrigin(0.5);
    this.load.on('progress', (v: number) => text.setText(`Cargando el bondi… ${Math.round(v * 100)} %`));
    for (const a of presentAssets()) {
      if (a.frames) this.load.spritesheet(a.key, assetUrl(a.key)!, { frameWidth: a.frames.width, frameHeight: a.frames.height, endFrame: a.frames.count - 1 });
      else this.load.image(a.key, assetUrl(a.key)!);
    }
  }

  create() {
    const params = new URLSearchParams(window.location.search);
    this.registry.set('demo', params.has('demo'));
    if (params.has('reset')) resetProgress();
    const plata = Number(params.get('plata'));
    if (plata > 0) {
      const p = getProgress(this);
      setProgress(this, { ...p, pesos: p.pesos + plata });
    }
    const settings = getSettings(this);
    music.setVolume(settings.volume);
    music.setEnabled(settings.musicOn);
    // Browsers only start audio after a gesture: the first click or key unlocks the cumbia.
    const unlock = () => music.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    const nivel = Number(params.get('nivel'));
    const escena = params.get('escena');
    if (nivel >= 1 && nivel <= levels.length) this.scene.start(levels[nivel - 1].mode === 'boss' ? 'boss' : 'game', { levelIndex: nivel - 1, deck: getProgress(this).deck });
    else if (escena && this.scene.get(escena)) this.scene.start(escena);
    else this.scene.start('menu');
  }
}
