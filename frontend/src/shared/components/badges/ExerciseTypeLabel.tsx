import { exerciseTypeName, isKnownExerciseType } from '../../i18n/exerciseTypeName';
import styles from './ExerciseTypeLabel.module.css';

/** Props of the exercise type label. */
export interface ExerciseTypeLabelProps {
  /** Type as the backend sends it: `fuerza`, `cardio` or `flexibilidad`. */
  type: string;
}

/**
 * Exercise type with its colored dot: purple Fuerza, blue Cardio, green Flexibilidad.
 *
 * @remarks
 * The same colors as the proportion sliders of Generar rutina (tokens
 * `--color-exercise-*`), so a type reads the same everywhere. An unknown
 * type keeps its text with a gray dot.
 *
 * @param props - Label properties.
 */
export function ExerciseTypeLabel({ type }: ExerciseTypeLabelProps) {
  const colorClass = isKnownExerciseType(type) ? styles[type] : styles.unknown;
  return (
    <span className={styles.label}>
      <span className={`${styles.dot} ${colorClass ?? ''}`} aria-hidden="true" />
      {exerciseTypeName(type)}
    </span>
  );
}
