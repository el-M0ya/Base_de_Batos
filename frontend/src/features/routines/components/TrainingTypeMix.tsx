import { exerciseTypeName } from '../../../shared/i18n/exerciseTypeName';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import styles from './TrainingTypeMix.module.css';

/** Props of the training type mix. */
export interface TrainingTypeMixProps {
  /** Share of strength exercises, as a percentage (0–100) or a fraction (0–1). */
  strength: number;
  cardio: number;
  flexibility: number;
}

/**
 * Converts the three shares to fractions.
 *
 * @remarks
 * The database stores percentages (`NUMERIC(5,2)`, sum ≤ 100), but older data
 * and mocks use fractions; a sum up to 1 is read as fractions.
 */
function toFractions(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => (total <= 1 ? value : value / 100));
}

/**
 * Strength / cardio / flexibility split of a routine: one stacked bar plus a legend.
 *
 * @remarks
 * Uses the exercise type colors (`--color-exercise-*`), the same as
 * `ExerciseTypeLabel` and the Generar rutina sliders.
 *
 * @param props - The three shares.
 */
export function TrainingTypeMix({ strength, cardio, flexibility }: TrainingTypeMixProps) {
  const [strengthShare = 0, cardioShare = 0, flexibilityShare = 0] = toFractions([
    strength,
    cardio,
    flexibility,
  ]);
  const types = [
    { key: 'fuerza', share: strengthShare },
    { key: 'cardio', share: cardioShare },
    { key: 'flexibilidad', share: flexibilityShare },
  ] as const;

  return (
    <div className={styles.mix}>
      {/* Decorative: the legend below carries the same numbers as text. */}
      <div className={styles.bar} aria-hidden="true">
        {types
          .filter((type) => type.share > 0)
          .map((type) => (
            <span
              key={type.key}
              className={`${styles.segment} ${styles[type.key]}`}
              style={{ flexGrow: type.share }}
            />
          ))}
      </div>
      <ul className={styles.legend} aria-label={messages.routineDetail.mixLabel}>
        {types.map((type) => (
          <li
            key={type.key}
            className={`${styles.legendItem} ${type.share === 0 ? styles.empty : ''}`}
          >
            <span className={`${styles.dot} ${styles[type.key]}`} aria-hidden="true" />
            <span className={styles.typeName}>{exerciseTypeName(type.key)}</span>
            <span className={styles.share}>{formatPercent(type.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
