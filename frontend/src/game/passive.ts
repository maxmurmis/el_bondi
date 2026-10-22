import config from '../data/interaction.json';

export type PassiveMode = 'shoot' | 'repair' | 'accelerate';
export const PASSIVE_MODES: Array<{ id: PassiveMode; label: string }> = [
  { id: 'shoot', label: 'Disparar' }, { id: 'repair', label: 'Reparar' }, { id: 'accelerate', label: 'Acelerar' },
];
/** The bus always fires; repairing or accelerating costs part of the basic attack's damage. */
export function passiveAttackFactor(mode: PassiveMode): number {
  return mode === 'shoot' ? 1 : config.passive.otherModesAttackFactor;
}
export function passiveSpeed(mode: PassiveMode): number {
  return mode === 'accelerate' ? config.passive.accelerateMultiplier : 1;
}
export function passiveRepair(mode: PassiveMode, hp: number, maxHp: number, dtMs: number): number {
  return mode === 'repair' ? Math.min(maxHp, hp + config.passive.repairHpPerSecond * dtMs / 1000) : hp;
}
/** One-line explanation shown under the selector, built from the same numbers the sim uses. */
export function passiveDescription(mode: PassiveMode): string {
  const half = `disparo al ${Math.round(config.passive.otherModesAttackFactor * 100)} %`;
  if (mode === 'repair') return `+${config.passive.repairHpPerSecond} de vida por segundo · ${half}`;
  if (mode === 'accelerate') return `×${config.passive.accelerateMultiplier} de velocidad · ${half}`;
  return 'Disparo completo';
}
