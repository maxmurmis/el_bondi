import Phaser from 'phaser';

/*
 * Pixel-art helpers for the Caminito look: painted corrugated sheet metal, fileteado borders and
 * palette swaps. Everything is drawn on a small canvas at "art pixel" resolution and shown scaled
 * by an integer factor, so edges stay crisp with `pixelArt: true`.
 */

export const NAVY = '#0d1b3d';
export const CREAM = '#fbecdc';

type Ctx = CanvasRenderingContext2D;

/** Create (or replace) a canvas texture of w×h art pixels and draw on it. */
export function pixelTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Darken (f < 1) or lighten (f > 1) a #rrggbb color. */
export function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (f <= 1 ? c * f : c + (255 - c) * (f - 1)));
  return `#${ch.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`;
}

/** Desaturate toward grey-brown, for old and rusted metal. */
export function weather(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const grey = 0.3 * r + 0.59 * g + 0.11 * b;
  const target = [grey * 0.9 + 20, grey * 0.8 + 8, grey * 0.65];
  const mix = [r, g, b].map((c, i) => c + (target[i] - c) * amount);
  return `#${mix.map((c) => Math.round(Math.max(0, Math.min(255, c * 0.8))).toString(16).padStart(2, '0')).join('')}`;
}

/** Deterministic random numbers, so the rust stays in the same place on every visit. */
export function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** Corrugated sheet: vertical ribs of 4 art pixels (base, light, base, dark). */
export function corrugated(ctx: Ctx, x: number, y: number, w: number, h: number, base: string) {
  const ribs = [base, shade(base, 1.25), base, shade(base, 0.72)];
  for (let i = 0; i < w; i++) rect(ctx, x + i, y, 1, h, ribs[i % 4]);
  // Horizontal seam where two sheets overlap.
  rect(ctx, x, y + Math.floor(h * 0.55), w, 1, shade(base, 0.6));
}

/** Rust blotches and drips on a sheet. */
export function rust(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const tones = ['#7a3b16', '#9c4a1a', '#5c2a10', '#b0602a'];
  for (let i = 0; i < 26; i++) {
    const bx = x + Math.floor(r() * w);
    const by = y + Math.floor(r() * h);
    const size = 1 + Math.floor(r() * 4);
    for (let k = 0; k < size * 3; k++) {
      const px = bx + Math.floor((r() - 0.5) * size * 2);
      const py = by + Math.floor((r() - 0.5) * size * 2);
      if (px >= x && px < x + w && py >= y && py < y + h) rect(ctx, px, py, 1, 1, tones[Math.floor(r() * tones.length)]);
    }
    if (r() < 0.4) {
      const len = 2 + Math.floor(r() * 6);
      rect(ctx, bx, by, 1, Math.min(len, y + h - by), '#7a3b16');
    }
  }
}

/** One fileteado curl: a small square spiral, mirrored with sx/sy (±1). */
export function voluta(ctx: Ctx, x: number, y: number, sx: number, sy: number, color: string, accent: string) {
  const dots: Array<[number, number, string]> = [
    [0, 0, color], [1, 0, color], [2, 0, color], [3, 0, color], [4, 1, color], [4, 2, color], [4, 3, color],
    [3, 4, color], [2, 4, color], [1, 3, color], [1, 2, color], [2, 2, accent], [5, 0, color], [6, 0, color],
    [0, 1, color], [0, 2, color],
  ];
  for (const [dx, dy, c] of dots) rect(ctx, x + dx * sx, y + dy * sy, 1, 1, c);
}

/** Fileteado frame: double line with curls in the corners and a small diamond in each side. */
export function filete(ctx: Ctx, x: number, y: number, w: number, h: number, line: string, accent: string) {
  rect(ctx, x, y, w, 1, line);
  rect(ctx, x, y + h - 1, w, 1, line);
  rect(ctx, x, y, 1, h, line);
  rect(ctx, x + w - 1, y, 1, h, line);
  rect(ctx, x + 2, y + 2, w - 4, 1, accent);
  rect(ctx, x + 2, y + h - 3, w - 4, 1, accent);
  rect(ctx, x + 2, y + 2, 1, h - 4, accent);
  rect(ctx, x + w - 3, y + 2, 1, h - 4, accent);
  voluta(ctx, x + 3, y + 3, 1, 1, line, accent);
  voluta(ctx, x + w - 4, y + 3, -1, 1, line, accent);
  voluta(ctx, x + 3, y + h - 4, 1, -1, line, accent);
  voluta(ctx, x + w - 4, y + h - 4, -1, -1, line, accent);
}

/** A small diamond ornament centered at (x, y). */
export function diamond(ctx: Ctx, x: number, y: number, color: string, center: string) {
  rect(ctx, x, y - 2, 1, 1, color);
  rect(ctx, x - 1, y - 1, 3, 1, color);
  rect(ctx, x - 2, y, 5, 1, color);
  rect(ctx, x - 1, y + 1, 3, 1, color);
  rect(ctx, x, y + 2, 1, 1, color);
  rect(ctx, x, y, 1, 1, center);
}

/** Pixel padlock, 9×10 art pixels, top-left at (x, y). */
export function padlock(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 2, y, 5, 1, NAVY);
  rect(ctx, x + 1, y + 1, 1, 3, NAVY);
  rect(ctx, x + 7, y + 1, 1, 3, NAVY);
  rect(ctx, x + 2, y + 1, 5, 1, '#9aa3ad');
  rect(ctx, x + 2, y + 1, 1, 3, '#cfd6dd');
  rect(ctx, x + 6, y + 1, 1, 3, '#9aa3ad');
  rect(ctx, x, y + 4, 9, 6, NAVY);
  rect(ctx, x + 1, y + 5, 7, 4, '#d9a400');
  rect(ctx, x + 1, y + 5, 7, 1, '#ffd54f');
  rect(ctx, x + 4, y + 6, 1, 2, NAVY);
}

/** Wooden plank from (x0, y0) to (x1, y1), 4 art pixels thick, with a nail on each end. */
export function plank(ctx: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    rect(ctx, x, y - 2, 1, 6, NAVY);
    rect(ctx, x, y - 1, 1, 1, '#c8955a');
    rect(ctx, x, y, 1, 2, '#a5733e');
    rect(ctx, x, y + 2, 1, 1, '#7d5329');
  }
  for (const [nx, ny] of [[x0 + 2, y0 + Math.sign(y1 - y0) * 2], [x1 - 2, y1 - Math.sign(y1 - y0) * 2]]) {
    rect(ctx, nx, ny, 1, 1, '#dfe4ea');
  }
}

/**
 * Palette-swap the bus sprite into a rival club's colors and shrink it to its art pixels.
 * The source PNG is drawn with art pixels of `step` screen pixels; each one is sampled at its
 * center. Red becomes `body`, white becomes `stripe`; the shading of each pixel is kept.
 * Returns the art-pixel size of the new texture, or null if the source texture is missing.
 */
export function recolorBus(scene: Phaser.Scene, srcKey: string, dstKey: string, body: string, stripe: string, step = 6) {
  if (!scene.textures.exists(srcKey)) return null;
  const img = scene.textures.get(srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const src = document.createElement('canvas');
  src.width = img.width;
  src.height = img.height;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  if (!sctx) return null;
  sctx.drawImage(img, 0, 0);
  const data = sctx.getImageData(0, 0, img.width, img.height).data;
  const nw = Math.floor(img.width / step);
  const nh = Math.floor(img.height / step);
  const toRgb = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const bodyRgb = toRgb(body);
  const stripeRgb = toRgb(stripe);
  const paint = (target: number[], lum: number) =>
    target.map((c) => (lum <= 1 ? c * lum : c + (255 - c) * Math.min(1, lum - 1) * 0.6)).map((c) => Math.round(Math.max(0, Math.min(255, c))));
  pixelTexture(scene, dstKey, nw, nh, (ctx) => {
    const out = ctx.createImageData(nw, nh);
    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        const si = ((y * step + (step >> 1)) * img.width + x * step + (step >> 1)) * 4;
        let r = data[si];
        let g = data[si + 1];
        let b = data[si + 2];
        const a = data[si + 3];
        if (r > 60 && r > g * 2.2 && r > b * 1.8) {
          [r, g, b] = paint(bodyRgb, r / 228);
        } else if (r > 170 && g > 160 && b > 140 && Math.max(r, g, b) - Math.min(r, g, b) < 60) {
          [r, g, b] = paint(stripeRgb, (r + g + b) / (251 + 236 + 220));
        }
        const o = (y * nw + x) * 4;
        out.data[o] = r;
        out.data[o + 1] = g;
        out.data[o + 2] = b;
        out.data[o + 3] = a > 128 ? 255 : 0;
      }
    }
    ctx.putImageData(out, 0, 0);
  });
  return { w: nw, h: nh };
}
