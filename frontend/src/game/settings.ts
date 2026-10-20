/** Player settings, stored apart from progress so resetting one never touches the other. */

export interface Settings {
  version: 1;
  /** Master volume, 0–1. */
  volume: number;
  musicOn: boolean;
}

export const SETTINGS_KEY = 'el_bondi_settings';

export function defaultSettings(): Settings {
  return { version: 1, volume: 0.7, musicOn: true };
}

export function loadSettings(storage: Pick<Storage, 'getItem'> | undefined): Settings {
  const fresh = defaultSettings();
  try {
    const text = storage?.getItem(SETTINGS_KEY);
    if (!text) return fresh;
    const raw = JSON.parse(text) as Partial<Settings>;
    const volume = Number(raw.volume);
    return {
      version: 1,
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : fresh.volume,
      musicOn: typeof raw.musicOn === 'boolean' ? raw.musicOn : fresh.musicOn,
    };
  } catch {
    return fresh;
  }
}

export function saveSettings(storage: Pick<Storage, 'setItem'> | undefined, s: Settings) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Storage blocked: settings last for this session only.
  }
}
