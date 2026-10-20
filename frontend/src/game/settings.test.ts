import { describe, expect, it } from 'vitest';
import { defaultSettings, loadSettings, saveSettings, SETTINGS_KEY } from './settings';

const mem = (init: Record<string, string> = {}) => {
  const d = { ...init };
  return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => void (d[k] = v) };
};

describe('settings', () => {
  it('ida y vuelta', () => {
    const st = mem();
    saveSettings(st, { version: 1, volume: 0.3, musicOn: false });
    expect(loadSettings(st)).toEqual({ version: 1, volume: 0.3, musicOn: false });
  });

  it('acota el volumen y descarta basura', () => {
    expect(loadSettings(mem({ [SETTINGS_KEY]: JSON.stringify({ volume: 7, musicOn: 'si' }) }))).toEqual({ ...defaultSettings(), volume: 1 });
    expect(loadSettings(mem({ [SETTINGS_KEY]: '{roto' }))).toEqual(defaultSettings());
  });
});
