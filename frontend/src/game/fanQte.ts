import config from '../data/interaction.json';
import type { Point } from './levels';

export const fanConfig = config.fan;
export const mobileConfig = config.mobile;

export const qteScheduleConfig = config.qteSchedule;

/** Every intervention event and how long it keeps the player busy; a new QTE only needs an entry here. */
export const qteDurationsMs = { fan: fanConfig.durationMs, mobile: mobileConfig.durationMs };
export type QteKind = keyof typeof qteDurationsMs;
export interface ScheduledQte { kind: QteKind; atMs: number }

/** Shuffle the QTEs and space them out at random: each one waits until the previous one is over plus a random gap. */
export function rollQteSchedule(rand: () => number = Math.random): ScheduledQte[] {
  const between = ([min, max]: number[]) => Math.round(min + rand() * (max - min));
  const kinds = Object.keys(qteDurationsMs) as QteKind[];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rand() * (i + 1)));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  let atMs = between(qteScheduleConfig.firstAtWindowMs);
  return kinds.map((kind) => {
    const entry = { kind, atMs };
    atMs += qteDurationsMs[kind] + between(qteScheduleConfig.gapWindowMs);
    return entry;
  });
}
export interface FanQte { elapsedMs: number; hits: number }
/** Screen-space hit detection deliberately does not depend on camera transforms. */
export function clickFan(qte: FanQte, pointer: Point, center: Point): boolean {
  if (qte.elapsedMs >= fanConfig.durationMs || Math.hypot(pointer.x - center.x, pointer.y - center.y) > fanConfig.hitRadius) return false;
  qte.hits = Math.min(fanConfig.hitsRequired, qte.hits + 1);
  return true;
}
export function fanPosition(qte: FanQte, bus: Point, viewport: { width: number; height: number }): Point {
  const t = qte.elapsedMs / fanConfig.durationMs;
  const radius = fanConfig.initialRadius - t * fanConfig.approachDistance + qte.hits * fanConfig.pushPerHit;
  const angle = qte.elapsedMs / fanConfig.orbitMs;
  return { x: Math.max(130, Math.min(viewport.width - 130, bus.x + Math.cos(angle) * radius)), y: Math.max(250, Math.min(viewport.height - 250, bus.y - 100 + Math.sin(angle) * 45 - qte.hits * 4)) };
}
