import { messages } from '../i18n/messages';
import styles from './IntensityLabel.module.css';

/** Intensity values supported by the backend. */
const INTENSITY_TONES = {
  LOW: styles.low,
  MEDIUM: styles.medium,
  HIGH: styles.high,
} as const;

/** Backend enum values and the Spanish catalog values used by Exercises. */
const INTENSITY_KEYS = {
  LOW: 'LOW',
  BAJO: 'LOW',
  MEDIUM: 'MEDIUM',
  MEDIO: 'MEDIUM',
  HIGH: 'HIGH',
  ALTO: 'HIGH',
} as const;

function intensityKey(value: string): keyof typeof INTENSITY_TONES | undefined {
  const normalized = value.trim().toUpperCase() as keyof typeof INTENSITY_KEYS;
  return INTENSITY_KEYS[normalized];
}

/** Returns the localized plain-text value for an intensity (e.g. in a PDF). */
export function formatIntensityLabel(intensity: string | null): string {
  if (intensity === null || intensity.trim() === '') return messages.common.emptyValue;
  const key = intensityKey(intensity);
  return key === undefined ? intensity : messages.intensityLevels[key];
}

/** Training intensity badge with a muted background and colored label. */
export function IntensityLabel({ intensity }: { intensity: string }) {
  const key = intensityKey(intensity);
  const tone = key === undefined ? styles.unknown : INTENSITY_TONES[key];

  return <span className={[styles.badge, tone].join(' ')}>{formatIntensityLabel(intensity)}</span>;
}
