import Phaser from 'phaser';

/**
 * Amber LED matrix like the destination sign of a Buenos Aires colectivo.
 * Text is rendered with a 5×7 bitmap font into a grid of dots drawn with Graphics.
 */

// 5×7 glyphs, one string per row, '#' = LED on.
const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  Ñ: ['.####', '.....', '#...#', '##..#', '#.#.#', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '·': ['.....', '.....', '.....', '..#..', '.....', '.....', '.....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
};

/** Upper-case and drop accents (keeping Ñ) so every character has a glyph. */
export function ledText(text: string): string {
  return [...text.toUpperCase()].map((ch) => (ch === 'Ñ' ? ch : ch.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))).join('');
}

/** Columns of a text as 7-bit masks (bit 0 = top row), with one blank column between glyphs. */
export function ledColumns(text: string): number[] {
  const cols: number[] = [];
  [...ledText(text)].forEach((ch, i) => {
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    if (i > 0) cols.push(0);
    for (let x = 0; x < 5; x++) {
      let mask = 0;
      for (let y = 0; y < 7; y++) if (glyph[y][x] === '#') mask |= 1 << y;
      cols.push(mask);
    }
  });
  return cols;
}

const LED_ON = 0xffb300;
const LED_HOT = 0xffe082;
const LED_OFF = 0x3a2408;

/** A rectangular LED panel `cols`×7 with square dots of `pitch` px. */
export class LedPanel {
  readonly g: Phaser.GameObjects.Graphics;
  private frame: number[] = [];

  readonly x: number;
  readonly y: number;
  readonly cols: number;
  readonly pitch: number;

  constructor(scene: Phaser.Scene, x: number, y: number, cols: number, pitch: number) {
    this.x = x;
    this.y = y;
    this.cols = cols;
    this.pitch = pitch;
    this.g = scene.add.graphics();
    this.show([]);
  }

  get width() {
    return this.cols * this.pitch;
  }

  /** Draw the given columns (already positioned); missing columns are off. `reveal` lights only the first N. */
  show(columns: number[], reveal = Infinity) {
    const next = Array.from({ length: this.cols }, (_, i) => (i < reveal ? (columns[i] ?? 0) : 0));
    if (next.length === this.frame.length && next.every((c, i) => c === this.frame[i])) return;
    this.frame = next;
    const { g, pitch } = this;
    const dot = pitch - Math.max(1, Math.floor(pitch / 4));
    g.clear();
    for (let cx = 0; cx < this.cols; cx++) {
      for (let cy = 0; cy < 7; cy++) {
        const on = (next[cx] >> cy) & 1;
        const px = this.x + cx * pitch;
        const py = this.y + cy * pitch;
        g.fillStyle(on ? LED_ON : LED_OFF, 1).fillRect(px, py, dot, dot);
        if (on && dot >= 4) g.fillStyle(LED_HOT, 1).fillRect(px + 1, py + 1, Math.floor(dot / 2), Math.floor(dot / 2));
      }
    }
  }

  /** Text centered in the panel. */
  centered(text: string): number[] {
    const cols = ledColumns(text);
    const pad = Math.max(0, Math.floor((this.cols - cols.length) / 2));
    return [...new Array<number>(pad).fill(0), ...cols];
  }
}
