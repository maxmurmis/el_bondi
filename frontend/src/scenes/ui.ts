import Phaser from 'phaser';
import { COLORS, FONT } from './theme';

export const SELECTION_FONT = '"Press Start 2P", monospace';

/** Phaser bakes text into a texture: wait for the font before creating selection screens. */
export function selectionReady(scene: Phaser.Scene, build: () => void) {
  let cancelled = false;
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { cancelled = true; });
  const ready = document.fonts?.load(`12px ${SELECTION_FONT}`) ?? Promise.resolve();
  void ready.catch(() => undefined).then(() => {
    if (!cancelled && scene.scene.isActive()) build();
  });
}

/** Keep letter textures sharp when the 1280×720 canvas is enlarged on Retina displays. */
export function sharpenSelectionText(scene: Phaser.Scene) {
  for (const object of scene.children.list) {
    if (object instanceof Phaser.GameObjects.Text) object.setResolution(2);
  }
}

/** Small text button: a rectangle with a centered label. Returns both so callers can restyle them. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  opts: { enabled?: boolean; fill?: number; fontSize?: number; fontFamily?: string } = {},
) {
  const enabled = opts.enabled ?? true;
  const box = scene.add
    .rectangle(x, y, w, h, opts.fill ?? 0x2b303b)
    .setOrigin(0)
    .setStrokeStyle(2, enabled ? 0xffffff : 0x4a5262)
    .setAlpha(enabled ? 1 : 0.5);
  const text = scene.add
    .text(x + w / 2, y + h / 2, label, { fontFamily: opts.fontFamily ?? FONT, fontSize: `${opts.fontSize ?? 15}px`, color: COLORS.text })
    .setOrigin(0.5)
    .setAlpha(enabled ? 1 : 0.5);
  if (enabled) {
    box.setInteractive({ useHandCursor: true });
    box.on('pointerover', () => box.setStrokeStyle(2, 0x69f0ae));
    box.on('pointerout', () => box.setStrokeStyle(2, 0xffffff));
    box.on('pointerdown', onClick);
  }
  return { box, text };
}

export function money(symbol: string, amount: number) {
  return `${symbol} ${amount.toLocaleString('es-AR')}`;
}
