import animation from '../data/animation.json';
import type { DefenderId } from './balance';
import type { DefenderState } from './sim';

export const ANIMATED_DEFENDERS: DefenderId[] = ['barra', 'sindicalista'];

export function unitTextureKey(type: DefenderId, variant: number): string {
  return ANIMATED_DEFENDERS.includes(type) || variant > 0 ? `${type}_v${variant + 1}` : type;
}

/** The simulation clock makes every pose deterministic, including pause and x2 speed. */
export function unitFrame(d: DefenderState, now: number): number {
  if (!ANIMATED_DEFENDERS.includes(d.type)) return 0;
  if (!d.alive) return 4;
  if (d.stunnedLeft > 0) return 1;
  const poseMs = d.type === 'sindicalista' ? animation.phonePoseMs : animation.stonePoseMs;
  if (now - d.actedAtMs < poseMs) return 3;
  return d.moving ? Math.floor(now / animation.walkFrameMs + d.id) % 3 : 1;
}

export function defeatAlpha(d: DefenderState, now: number): number {
  return d.alive ? 1 : Math.max(0, 1 - (now - d.defeatedAtMs) / animation.defeatFadeMs);
}

export function vehicleFrame(timeMs: number): number {
  return Math.floor(timeMs / animation.vehicleFrameMs) % 3;
}
