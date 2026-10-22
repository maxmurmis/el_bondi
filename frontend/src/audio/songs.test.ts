import { describe, expect, it } from 'vitest';
import { SONGS } from './songs';

describe('playlist', () => {
  it('has the original song first and four songs in total', () => {
    expect(SONGS[0].name).toBe('Cumbia del bondi');
    expect(SONGS).toHaveLength(4);
  });

  it.each(SONGS.map((s) => [s.name, s] as const))('%s is 8 bars of 16 steps over a 4-chord loop', (_name, song) => {
    expect(song.bars).toHaveLength(4);
    expect(song.melody).toHaveLength(8);
    for (const bar of song.melody) {
      expect(bar).toHaveLength(16);
      for (const n of bar) expect(n === 0 || (n >= 55 && n <= 88)).toBe(true);
    }
    expect(song.bpm).toBeGreaterThanOrEqual(80);
    expect(song.bpm).toBeLessThanOrEqual(110);
  });
});
