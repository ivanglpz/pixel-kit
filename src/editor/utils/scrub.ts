const SHIFT_MULTIPLIER = 10;
const ALT_MULTIPLIER = 0.1;

export interface StepModifiers {
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

interface ScrubOptions extends StepModifiers {
  readonly step: number;
}

export function stepMultiplier(modifiers: StepModifiers): number {
  if (modifiers.shiftKey) return SHIFT_MULTIPLIER;
  if (modifiers.altKey) return ALT_MULTIPLIER;
  return 1;
}

export function scrubValue(
  start: number,
  deltaX: number,
  options: ScrubOptions,
): number {
  return start + deltaX * options.step * stepMultiplier(options);
}
