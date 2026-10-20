import Phaser from 'phaser';
import type { Barrio } from '../game/barrios';

/*
 * Art for the neighborhood select screen, built at runtime from the PNGs that already exist:
 * the bus and the stadium are palette-swapped to each club's colors, then composed into a
 * portrait texture (`retrato_<id>`). Without the PNGs the portrait is only the club backdrop.
 */

export const PORTRAIT_W = 240;
export const PORTRAIT_H = 272;

type Rgb = [number, number, number];

/** A pixel family to recolor: which pixels match, and the color they become. */
interface Swap {
  match: (h: number, s: number, l: number) => boolean;
  to: string;
}

const isRed = (h: number, s: number) => s > 0.4 && (h < 14 || h > 335);
const isWhite = (_h: number, s: number, l: number) => s < 0.2 && l > 0.7;
const isBlue = (h: number, s: number) => s > 0.3 && h > 200 && h < 250;
const isGold = (h: number, s: number) => s > 0.45 && h > 34 && h < 62;

/** Build (once) the portrait texture of a neighborhood and return its key. */
export function portraitTexture(scene: Phaser.Scene, b: Barrio): string {
  const key = `retrato_${b.id}`;
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT_W;
  canvas.height = PORTRAIT_H;
  const ctx = canvas.getContext('2d')!;
  drawBackdrop(ctx, b);

  const stadium = sourceImage(scene, 'bombonera');
  if (stadium) {
    const swapped = b.id === 'la_boca' ? stadium : recolor(stadium, [
      { match: (h, s) => isBlue(h, s), to: b.colorLocal[0] },
      { match: (h, s) => isGold(h, s), to: b.colorLocal[1] },
    ]);
    blit(ctx, swapped, 4, 18, 232);
  }
  const bus = sourceImage(scene, 'bondi_se');
  if (bus) {
    const swapped = b.id === 'la_boca' ? bus : recolor(bus, [
      { match: (h, s) => isRed(h, s), to: b.colorBondi[0] },
      { match: isWhite, to: b.colorBondi[1] },
    ]);
    blit(ctx, swapped, 0, 92, 236);
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Club backdrop: home color with a band of the accent, a dark horizon and a cobblestone floor. */
function drawBackdrop(ctx: CanvasRenderingContext2D, b: Barrio) {
  const [main, accent] = b.colorLocal.map(hexRgb);
  const W = PORTRAIT_W;
  const H = PORTRAIT_H;
  // Sky in four flat bands, darker at the top: reads as dusk and keeps the bus in front.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = css(shade(main, 0.32 + i * 0.12));
    ctx.fillRect(0, i * 28, W, 28);
  }
  ctx.fillStyle = css(shade(accent, 0.62));
  ctx.fillRect(0, 112, W, 40);
  ctx.fillStyle = css(shade(main, 0.5));
  ctx.fillRect(0, 152, W, 36);
  // Cobblestones: two alternating rows of 8×4 stones.
  ctx.fillStyle = '#3b3f52';
  ctx.fillRect(0, 188, W, H - 188);
  ctx.fillStyle = '#4c5168';
  for (let y = 192; y < H; y += 8) {
    for (let x = (y / 8) % 2 === 0 ? 0 : 6; x < W; x += 12) ctx.fillRect(x, y, 8, 4);
  }
}

function sourceImage(scene: Phaser.Scene, key: string): CanvasImageSource | undefined {
  if (!scene.textures.exists(key)) return undefined;
  return scene.textures.get(key).getSourceImage() as CanvasImageSource;
}

/** Draw `img` scaled to `width` (keeping aspect) with smooth downscale, so outlines survive. */
function blit(ctx: CanvasRenderingContext2D, img: CanvasImageSource, x: number, y: number, width: number) {
  const iw = (img as HTMLImageElement).width;
  const ih = (img as HTMLImageElement).height;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, width, Math.round((ih * width) / iw));
  ctx.imageSmoothingEnabled = false;
}

/**
 * Palette swap: every pixel of a family takes the target hue and saturation, and keeps its
 * relative lightness (measured against the family's mean), so the sprite's shading survives.
 */
function recolor(img: CanvasImageSource, swaps: Swap[]): HTMLCanvasElement {
  const iw = (img as HTMLImageElement).width;
  const ih = (img as HTMLImageElement).height;
  const c = document.createElement('canvas');
  c.width = iw;
  c.height = ih;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, iw, ih);
  const px = data.data;
  const family = new Int8Array(iw * ih).fill(-1);
  const lightness = new Float32Array(iw * ih);
  const sum = swaps.map(() => 0);
  const count = swaps.map(() => 0);
  for (let i = 0; i < iw * ih; i++) {
    if (px[i * 4 + 3] < 8) continue;
    const [h, s, l] = rgbToHsl(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    lightness[i] = l;
    const f = swaps.findIndex((sw) => sw.match(h, s, l));
    if (f < 0) continue;
    family[i] = f;
    sum[f] += l;
    count[f]++;
  }
  const targets = swaps.map((sw) => rgbToHsl(...hexRgb(sw.to)));
  for (let i = 0; i < iw * ih; i++) {
    const f = family[i];
    if (f < 0) continue;
    const [th, ts, tl] = targets[f];
    const ratio = lightness[i] / (sum[f] / count[f]);
    const l = ratio <= 1 ? tl * ratio : tl + (1 - tl) * Math.min(1, (ratio - 1) * 0.8);
    const [r, g, bl] = hslToRgb(th, ts, Math.min(1, Math.max(0, l)));
    px[i * 4] = r;
    px[i * 4 + 1] = g;
    px[i * 4 + 2] = bl;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

export function hexRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade([r, g, b]: Rgb, k: number): Rgb {
  return [Math.round(r * k), Math.round(g * k), Math.round(b * k)];
}

function css([r, g, b]: Rgb) {
  return `rgb(${r},${g},${b})`;
}

function rgbToHsl(r: number, g: number, b: number): Rgb {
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

function hslToRgb(h: number, s: number, l: number): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
