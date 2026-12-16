import { formatPercent } from '../../../shared/i18n/formatPercent';
import styles from './CompositionBar.module.css';

/** Props for the composition bar. */
export interface CompositionBarProps {
  /** Strength fraction (0–1). */
  strength: number;
  /** Cardio fraction (0–1). */
  cardio: number;
  /** Flexibility fraction (0–1). */
  flexibility: number;
}

/**
 * Horizontal bar showing exercise type composition.
 *
 * @remarks
 * Fixed segment order: Fuerza → Cardio → Flexibilidad.
 * Colors from ExerciseTypeLabel tokens:
 *   --color-exercise-fuerza (purple/primary)
 *   --color-exercise-cardio (blue/link)
 *   --color-exercise-flexibilidad (green/success)
 * Never normalizes - draws ratios as received.
 * Legend below: "Fuerza 50 % · Cardio 30 % · Flexibilidad 20 %"
 * Height: 8px, --radius-pill
 */
export function CompositionBar({ strength, cardio, flexibility }: CompositionBarProps) {
  const segments = [
    { label: 'Fuerza', value: strength, color: 'var(--color-exercise-fuerza)' },
    { label: 'Cardio', value: cardio, color: 'var(--color-exercise-cardio)' },
    { label: 'Flexibilidad', value: flexibility, color: 'var(--color-exercise-flexibilidad)' },
  ] as const;

  const total = strength + cardio + flexibility;
  const hasData = total > 0;

  return (
    <div className={styles.wrapper}>
      <div className={styles.bar} aria-hidden="true">
        {hasData &&
          segments.map((segment) => (
            <span
              key={segment.label}
              className={styles.segment}
              style={{ flexGrow: segment.value, background: segment.color } as React.CSSProperties}
            />
          ))}
      </div>
      <p className={styles.legend} aria-hidden="true">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => `${s.label} ${formatPercent(s.value)}`)
          .join(' · ')}
      </p>
    </div>
  );
}
