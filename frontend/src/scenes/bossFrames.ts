import type Phaser from 'phaser';
import type { BossState, Minion } from '../game/boss';

/** Frame rectangles leave the original approved artwork intact, including its alpha channel. */
export function registerBossFrames(scene: Phaser.Scene) {
  if (scene.textures.exists('gorilon_v2')) {
    const t = scene.textures.get('gorilon_v2');
    // Trim each pose's empty margins without changing character scale. The generator's
    // raised arms and tired hands exceed a strict 512px row, so avoid bleeding into neighbours.
    const poses = [[0, 0, 512, 515], [512, 0, 512, 515], [1024, 0, 512, 570], [0, 535, 512, 400], [512, 560, 512, 410], [1024, 600, 512, 330]];
    poses.forEach(([x, y, w, h], i) => { if (!t.has(`pose-${i}`)) t.add(`pose-${i}`, 0, x, y, w, h); });
  }
  if (scene.textures.exists('gorilon_sequences')) {
    const t = scene.textures.get('gorilon_sequences');
    const rows = [{ y: 14, h: 254 }, { y: 270, h: 285 }, { y: 575, h: 181 }, { y: 775, h: 239 }];
    rows.forEach((r, row) => {
      for (let col = 0; col < 4; col++) if (!t.has(`${row}-${col}`)) t.add(`${row}-${col}`, 0, col * 384, r.y, 384, r.h);
    });
  }
  if (scene.textures.exists('gorilon_combat')) {
    const t = scene.textures.get('gorilon_combat');
    // Generated combat strip: equal 724px cells, aligned parapets at y≈650.
    for (let col = 0; col < 3; col++) if (!t.has(String(col))) t.add(String(col), 0, col * 724, 50, 724, 610);
  }
  if (scene.textures.exists('monitos')) {
    const t = scene.textures.get('monitos');
    const hero = [[8, 165, 510, 460], [520, 180, 490, 440], [1015, 135, 515, 490]];
    hero.forEach(([x, y, w, h], col) => { if (!t.has(`hero-${col}`)) t.add(`hero-${col}`, 0, x, y, w, h); });
    // The nine small poses are used as movement/attack frames, with the full hero as idle.
    const frames = [[8, 705, 175, 194], [175, 675, 205, 224], [380, 650, 118, 249],
      [515, 715, 150, 184], [665, 715, 155, 184], [820, 700, 190, 199],
      [1015, 715, 168, 184], [1183, 640, 150, 265], [1333, 640, 200, 265]];
    frames.forEach(([x, y, w, h], i) => { if (!t.has(`action-${i}`)) t.add(`action-${i}`, 0, x, y, w, h); });
  }
}

export function bossFrame(s: BossState, endElapsed: number): { key: string; frame: string } {
  if (s.outcome === 'defeat') return { key: 'gorilon_sequences', frame: `3-${Math.min(3, Math.floor(endElapsed / 280))}` };
  if (s.outcome === 'victory') return { key: 'gorilon_combat', frame: '2' };
  const p = 1 - s.boss.leftMs / s.boss.durationMs;
  const phase = s.boss.phase;
  if (phase === 'windup') return s.boss.attack === 'stone'
    ? { key: 'gorilon_combat', frame: '1' }
    : { key: 'gorilon_sequences', frame: `1-${p < 0.3 ? 0 : 1}` };
  if (phase === 'impact') return s.boss.attack === 'drum'
    ? { key: 'gorilon_sequences', frame: `1-${p < 0.45 ? 2 : 3}` }
    : { key: 'gorilon_combat', frame: '0' };
  if (phase === 'vulnerable') return { key: 'gorilon_combat', frame: '2' };
  if (phase === 'laugh') return { key: 'gorilon_sequences', frame: `0-${Math.floor(p * 6) % 2}` };
  if (phase === 'chant') return { key: 'gorilon_sequences', frame: `0-${2 + Math.floor(p * 6) % 2}` };
  if (phase === 'hide' || phase === 'emerge') {
    const index = Math.min(3, Math.floor((phase === 'hide' ? p : 1 - p) * 4));
    return { key: 'gorilon_sequences', frame: `2-${index}` };
  }
  return { key: 'gorilon_sequences', frame: '2-3' };
}

export function minionFrame(m: Minion, time: number): string {
  const kind = m.kind === 'trepador' ? 0 : m.kind === 'cascotero' ? 1 : 2;
  if (m.stunnedMs > 0) return `hero-${kind}`;
  if (m.kind === 'trepador') return m.attached ? 'action-2' : Math.floor(time / 220) % 2 ? 'action-1' : 'action-0';
  return `action-${kind * 3 + Math.floor(time / 240) % 3}`;
}
