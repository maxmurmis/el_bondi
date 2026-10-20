import type Phaser from 'phaser';
import { music } from '../audio/cumbia';
import { loadProgress, saveProgress, type Progress } from '../game/progression';
import { loadSettings, saveSettings, type Settings } from '../game/settings';

/** Progress and settings live in the game registry while playing and in localStorage between sessions. */

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function getProgress(scene: Phaser.Scene): Progress {
  let p = scene.registry.get('progress') as Progress | undefined;
  if (!p) {
    p = loadProgress(storage());
    scene.registry.set('progress', p);
  }
  return p;
}

export function setProgress(scene: Phaser.Scene, p: Progress) {
  scene.registry.set('progress', p);
  saveProgress(storage(), p);
}

export function resetProgress() {
  try {
    storage()?.removeItem('el_bondi_progress');
  } catch {
    // Nothing to reset if storage is blocked.
  }
}

export function getSettings(scene: Phaser.Scene): Settings {
  let s = scene.registry.get('settings') as Settings | undefined;
  if (!s) {
    s = loadSettings(storage());
    scene.registry.set('settings', s);
  }
  return s;
}

/** Save settings and apply them to the music right away. */
export function setSettings(scene: Phaser.Scene, s: Settings) {
  scene.registry.set('settings', s);
  saveSettings(storage(), s);
  music.setVolume(s.volume);
  music.setEnabled(s.musicOn);
}
