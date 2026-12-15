import { intensityKey, intensityName, type IntensityKey } from '../../i18n/intensityName';
import styles from './IntensityLabel.module.css';

/** Color class of each intensity level. */
const INTENSITY_TONES: Record<IntensityKey, string | undefined> = {
  LOW: styles.low,
  MEDIUM: styles.medium,
  HIGH: styles.high,
};

/**
 * Training intensity badge with a muted background and colored label.
 *
 * @remarks
 * For plain text (tables exported to PDF), use `intensityName` from
 * `shared/i18n/intensityName`.
 */
export function IntensityLabel({ intensity }: { intensity: string }) {
  const key = intensityKey(intensity);
  const tone = key === undefined ? styles.unknown : INTENSITY_TONES[key];

  return <span className={[styles.badge, tone].join(' ')}>{intensityName(intensity)}</span>;
}
