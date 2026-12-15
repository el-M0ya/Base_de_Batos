import { useId } from 'react';
import { Button } from '../../../shared/components/forms/Button';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineExerciseType } from '../../../shared/types/routine';
import { EXERCISE_TYPES, PROPORTION_STEP, proportionTotal } from '../generationForm';
import styles from './ProportionSliders.module.css';

const t = messages.routineGeneration;

/** Props of the proportion controls. */
export interface ProportionSlidersProps {
  /** Percentage of each exercise type. */
  proportions: Record<RoutineExerciseType, number>;
  /** Called when one slider moves, with its new percentage. */
  onChange: (type: RoutineExerciseType, percentage: number) => void;
  /** Restores the default split. */
  onReset: () => void;
  /** Locks the controls while a routine is being generated. */
  disabled?: boolean;
}

/** Props of one slider. */
interface TypeSliderProps {
  type: RoutineExerciseType;
  value: number;
  onChange: (percentage: number) => void;
  disabled: boolean;
}

/** One exercise type: colored name, current percentage and a 5 % step slider. */
function TypeSlider({ type, value, onChange, disabled }: TypeSliderProps) {
  const id = useId();
  const percentage = t.form.percentage(value);
  return (
    <div className={`${styles.slider} ${styles[type]}`}>
      <div className={styles.sliderHeader}>
        <label htmlFor={id} className={styles.typeName}>
          <span className={styles.dot} aria-hidden="true" />
          {messages.exerciseTypes[type]}
        </label>
        <span className={styles.value} aria-hidden="true">
          {percentage}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={PROPORTION_STEP}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        disabled={disabled}
        aria-valuetext={percentage}
        className={styles.range}
      />
    </div>
  );
}

/**
 * Three independent sliders with a live split bar and the total (RF-21).
 *
 * @remarks
 * The sliders do not push each other: moving one never changes another, so
 * the trainer always knows why a value is what it is. The total under the
 * bar turns red while it is not 100 %, and the bar shows the gap (below 100)
 * or is cut at its end (above 100). The bar repeats what the sliders already
 * say, so screen readers skip it.
 *
 * @param props - Proportion controls properties.
 */
export function ProportionSliders({
  proportions,
  onChange,
  onReset,
  disabled = false,
}: ProportionSlidersProps) {
  const titleId = useId();
  const total = proportionTotal(proportions);
  const isValid = total === 100;

  return (
    <div role="group" aria-labelledby={titleId} className={styles.card}>
      <div className={styles.header}>
        <span id={titleId} className={styles.title}>
          {t.form.proportions}
        </span>
        <Button variant="ghost" onClick={onReset} disabled={disabled}>
          {t.form.reset}
        </Button>
      </div>

      <div className={styles.sliders}>
        {EXERCISE_TYPES.map((type) => (
          <TypeSlider
            key={type}
            type={type}
            value={proportions[type]}
            onChange={(percentage) => onChange(type, percentage)}
            disabled={disabled}
          />
        ))}
      </div>

      <div className={styles.bar} aria-hidden="true">
        {EXERCISE_TYPES.map((type) => (
          <span
            key={type}
            className={`${styles.segment} ${styles[type]}`}
            style={{ width: `${proportions[type]}%` }}
          />
        ))}
      </div>
      <p className={isValid ? styles.total : styles.totalInvalid} aria-live="polite">
        {isValid ? t.form.total(total) : t.form.totalInvalid(total)}
      </p>
    </div>
  );
}
