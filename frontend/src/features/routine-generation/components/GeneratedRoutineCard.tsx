import { useEffect, useId, useRef } from 'react';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { messages } from '../../../shared/i18n/messages';
import type {
  Routine,
  RoutineCompositionEntry,
  RoutineTargetIntensity,
} from '../../../shared/types/routine';
import styles from './GeneratedRoutineCard.module.css';

const t = messages.routineGeneration;

/** Props of the generated-routine card. */
export interface GeneratedRoutineCardProps {
  /** Routine returned by the backend. */
  routine: Routine;
  /** Name of the routine's program. */
  programName: string;
  /** Intensity the routine was generated with. */
  intensity: RoutineTargetIntensity;
  /** Exercise names by id; `undefined` while loading, and ids are shown meanwhile. */
  exerciseNames: ReadonlyMap<number, string> | undefined;
  /** Shows the form again with the same settings. */
  onGenerateAnother: () => void;
  /** Opens the routine detail. */
  onViewRoutine: () => void;
}

/** Text of an entry's sets, repetitions and rest. */
function prescriptionOf(entry: RoutineCompositionEntry): string {
  return t.result.prescription(entry.sets, entry.repetitions, entry.restSeconds);
}

/**
 * Prescription shared by every exercise, or `undefined` when they differ.
 *
 * @remarks
 * Today's balanced strategy gives every exercise 3 × 10 with 60 s rest, so
 * the card writes it once instead of on every row; if a future strategy
 * varies it, each row shows its own.
 */
function sharedPrescription(composition: readonly RoutineCompositionEntry[]): string | undefined {
  const texts = new Set(composition.map(prescriptionOf));
  return texts.size === 1 ? [...texts][0] : undefined;
}

/**
 * Result of a successful generation; it replaces the form (CA-05).
 *
 * @remarks
 * Shows the summary, the exercises by name in execution order and the two
 * next steps. Focus moves to its heading when it appears, so keyboard and
 * screen-reader users land on the result instead of on a button that is gone.
 *
 * @param props - Card properties.
 */
export function GeneratedRoutineCard({
  routine,
  programName,
  intensity,
  exerciseNames,
  onGenerateAnother,
  onViewRoutine,
}: GeneratedRoutineCardProps) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shared = sharedPrescription(routine.composition);
  const exercises = [...routine.composition].sort((a, b) => a.executionOrder - b.executionOrder);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <div className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          <CircleCheck size={24} />
        </span>
        <div>
          <h2 id={titleId} ref={headingRef} tabIndex={-1} className={styles.title}>
            {t.result.title(routine.name)}
          </h2>
          <p className={styles.status}>{t.result.status}</p>
        </div>
      </div>

      <dl className={styles.summary} aria-label={t.result.summaryLabel}>
        <div>
          <dt>{t.result.program}</dt>
          <dd>{programName}</dd>
        </div>
        <div>
          <dt>{t.result.intensity}</dt>
          <dd>{t.intensities[intensity]}</dd>
        </div>
        <div>
          <dt>{t.result.exercises}</dt>
          <dd>{exercises.length}</dd>
        </div>
      </dl>

      <div className={styles.exercises}>
        <div className={styles.listHeader}>
          <h3 className={styles.listTitle}>{t.result.exerciseList}</h3>
          {shared !== undefined && (
            <p className={styles.prescription}>{t.result.sharedPrescription(shared)}</p>
          )}
        </div>
        <ol className={styles.list}>
          {exercises.map((entry) => (
            <li key={entry.idExercise} className={styles.item}>
              <span className={styles.name}>
                {exerciseNames?.get(entry.idExercise) ??
                  t.result.exerciseFallback(entry.idExercise)}
              </span>
              {shared === undefined && (
                <span className={styles.prescription}>{prescriptionOf(entry)}</span>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onGenerateAnother}>
          {t.result.generateAnother}
        </Button>
        <Button onClick={onViewRoutine} icon={<ArrowRight size={18} />}>
          {t.result.viewRoutine}
        </Button>
      </div>
    </section>
  );
}
