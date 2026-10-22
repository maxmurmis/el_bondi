import Phaser from 'phaser';
import { hasTexture } from './draw';

/** Size of one art pixel in the bondi PNGs (the art is 128×96 upscaled ×6). */
export const BONDI_ART_PX = 6;

/**
 * Repaint a sprite in the team's colors and return the new texture key, or undefined when the
 * source PNG is missing. Red paint takes the main color and white takes the accent, keeping the
 * original shading. With `artPx` > 1 the texture keeps one texel per art pixel, so it scales up
 * crisp by whole numbers.
 */
export function teamTexture(scene: Phaser.Scene, source: string, colores: [string, string], artPx = BONDI_ART_PX): string | undefined {
  const key = `${source}__${colores[0].slice(1)}_${colores[1].slice(1)}`;
  if (scene.textures.exists(key)) return key;
  if (!hasTexture(scene, source)) return undefined;
  const ART_PX = artPx;

  const img = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const full = document.createElement('canvas');
  full.width = img.width;
  full.height = img.height;
  const fctx = full.getContext('2d')!;
  fctx.drawImage(img, 0, 0);
  const src = fctx.getImageData(0, 0, img.width, img.height).data;

  const w = Math.floor(img.width / ART_PX);
  const h = Math.floor(img.height / ART_PX);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  const out = ctx.createImageData(w, h);
  const main = hexToHsl(colores[0]);
  const accent = hexToHsl(colores[1]);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const half = Math.floor(ART_PX / 2);
      const si = ((y * ART_PX + half) * img.width + x * ART_PX + half) * 4;
      const di = (y * w + x) * 4;
      let [r, g, b] = [src[si], src[si + 1], src[si + 2]];
      const a = src[si + 3];
      const [hh, s, l] = rgbToHsl(r, g, b);
      if (a > 0 && l >= 0.72) {
        [r, g, b] = shade(accent, l - 0.92);
      } else if (a > 0 && (hh >= 340 || hh <= 15) && s > 0.4 && l > 0.08) {
        [r, g, b] = shade(main, l - 0.5);
      }
      out.data.set([r, g, b, a], di);
    }
  }
  ctx.putImageData(out, 0, 0);
  // Preserve sprite-sheet rectangles in the downsampled team texture.
  for (const name of scene.textures.get(source).getFrameNames(false)) {
    const frame = scene.textures.getFrame(source, name);
    tex.add(name, 0, frame.cutX / ART_PX, frame.cutY / ART_PX, frame.cutWidth / ART_PX, frame.cutHeight / ART_PX);
  }
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/** Target color moved by the source pixel's lightness offset, so shadows stay shadows. */
function shade([h, s, l]: [number, number, number], offset: number): [number, number, number] {
  const base = Math.max(l, 0.14);
  return hslToRgb(h, s, Phaser.Math.Clamp(base + offset * (base < 0.3 ? 0.6 : 1), 0.04, 0.97));
}

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
