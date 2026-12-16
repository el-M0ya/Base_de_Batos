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
 * Converts the three shares to fractions keyed by exercise type.
 *
 * @remarks
 * The database stores percentages (`NUMERIC(5,2)`, sum ≤ 100), but older data
 * and mocks use fractions; a sum up to 1 is read as fractions.
 */
function toFractions(values: readonly number[]): Record<string, number> {
  const total = values.reduce((sum, value) => sum + value, 0);
  const result: Record<string, number> = {};
  Object.keys(messages.exerciseTypes).forEach((key, index) => {
    const value = values[index];
    result[key] = total <= 1 ? (value ?? 0) : (value ?? 0) / 100;
  });
  return result;
}

/**
 * Strength / cardio / flexibility split of a routine: one stacked bar plus a legend.
 *
 * @remarks
 * Segment keys come from `messages.exerciseTypes`, so Spanish words live in
 * `messages.ts` only — never hardcoded in the component. Uses the exercise
 * type colors (`--color-exercise-*`), the same as `ExerciseTypeLabel` and the
 * Generar rutina sliders.
 *
 * @param props - The three shares.
 */
export function TrainingTypeMix({ strength, cardio, flexibility }: TrainingTypeMixProps) {
  const shares = toFractions([strength, cardio, flexibility]);

  const types = Object.entries(messages.exerciseTypes).map(([key, label]) => ({
    key,
    label,
    share: shares[key] ?? 0,
  }));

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
            <span className={styles.typeName}>{type.label}</span>
            <span className={styles.share}>{formatPercent(type.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
