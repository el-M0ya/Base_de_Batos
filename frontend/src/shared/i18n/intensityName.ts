import { messages } from './messages';

/** Canonical intensity levels (the backend enum). */
export type IntensityKey = keyof typeof messages.intensityLevels;

/** Backend enum values and the Spanish catalog values used by Exercises. */
const INTENSITY_KEYS: Record<string, IntensityKey> = {
  LOW: 'LOW',
  BAJO: 'LOW',
  MEDIUM: 'MEDIUM',
  MEDIO: 'MEDIUM',
  HIGH: 'HIGH',
  ALTO: 'HIGH',
};

/**
 * Canonical level of an intensity value, whatever its case or language.
 *
 * @param intensity - Value as the backend or the exercise catalog sends it.
 * @returns `LOW`, `MEDIUM` or `HIGH`, or `undefined` when unknown.
 */
export function intensityKey(intensity: string): IntensityKey | undefined {
  return INTENSITY_KEYS[intensity.trim().toUpperCase()];
}

/**
 * Readable name of an intensity ("MEDIUM" → "Medio"), e.g. for a PDF cell.
 *
 * @param intensity - Value as the backend sends it, or `null`.
 * @returns The Spanish label, the value itself when unknown, or the empty value.
 */
export function intensityName(intensity: string | null): string {
  if (intensity === null || intensity.trim() === '') return messages.common.emptyValue;
  const key = intensityKey(intensity);
  return key === undefined ? intensity : messages.intensityLevels[key];
}
