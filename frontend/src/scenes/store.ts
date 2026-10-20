import type Phaser from 'phaser';
import { loadProgress, saveProgress, type Progress } from '../game/progression';

/** Progress lives in the game registry while playing and in localStorage between sessions. */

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
