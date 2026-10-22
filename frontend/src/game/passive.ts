import config from '../data/interaction.json';

export type PassiveMode = 'shoot' | 'repair' | 'accelerate';
export const PASSIVE_MODES: Array<{ id: PassiveMode; label: string }> = [
  { id: 'shoot', label: 'Disparar' }, { id: 'repair', label: 'Reparar' }, { id: 'accelerate', label: 'Acelerar' },
];
export function passiveSpeed(mode: PassiveMode): number {
  return mode === 'accelerate' ? config.passive.accelerateMultiplier : 1;
}
export function passiveRepair(mode: PassiveMode, hp: number, maxHp: number, dtMs: number): number {
  return mode === 'repair' ? Math.min(maxHp, hp + config.passive.repairHpPerSecond * dtMs / 1000) : hp;
}
