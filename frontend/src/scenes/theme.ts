import type { DefenderId } from '../game/balance';

/** Placeholder look for the grey prototype. Sprites replace this in Phase 3. */
export const DEFENDER_LOOK: Record<DefenderId, { color: number; radius: number; label: string }> = {
  barra: { color: 0x1e5bd8, radius: 9, label: 'B' },
  lider: { color: 0x0b2f8a, radius: 14, label: 'L' },
  sindicalista: { color: 0x7d8796, radius: 11, label: 'S' },
  musicalizador: { color: 0xf2c200, radius: 12, label: 'M' },
  balconero: { color: 0x8e3fb5, radius: 11, label: 'Bc' },
};

export const COLORS = {
  background: '#1e2128',
  tileA: 0x3a3f4b,
  tileB: 0x434957,
  tileLine: 0x2a2e36,
  street: 0xd9c27a,
  river: 0xe53935,
  text: '#ffffff',
  muted: '#aeb4c0',
  good: '#b9f6ca',
  bad: '#ff8a80',
  gold: '#ffd54f',
};

export const FONT = 'system-ui, -apple-system, Segoe UI, sans-serif';
