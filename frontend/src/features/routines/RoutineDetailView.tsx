import { Alert } from '../../shared/components/Alert';
import { EmptyState } from '../../shared/components/EmptyState';
import { LoadingState } from '../../shared/components/LoadingState';
import { messages } from '../../shared/i18n/messages';
import type { Routine } from '../../shared/types/routine';
import type { RoutineValidation } from '../../shared/types/routine';
import { ROUTINE_STATUS_LABEL } from '../../shared/types/routine';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import styles from './RoutineDetailView.module.css';

const t = messages.routines;

/** Props for the routine detail view. */
export interface RoutineDetailViewProps {
  /** Routine to display. */
  routine: Routine | null;
  /** Whether the detail is being loaded. */
  loading: boolean;
  /** Error message if loading failed. */
  error: Error | null;
  /** Validation history of the routine (RF-25). */
  validations?: RoutineValidation[];
}

/** Renders a complete routine: parameters, composition, JSONB blocks, validations. */
export function RoutineDetailView({
  routine,
  loading,
  error,
  validations = [],
}: RoutineDetailViewProps) {
  if (loading) return <LoadingState />;
  if (error !== null) return <Alert>{error.message}</Alert>;
  if (routine === null)
    return <EmptyState title={t.errors.notFound} description={t.errors.loadFailed} />;

  const hasOrigin = routine.idRoutineOrigin !== undefined;
  const hasSuccessor = routine.idSuccessorRoutine !== undefined;

  return (
    <section className={styles.view} aria-labelledby="routine-detail-title">
      <div className={styles.header}>
        <h1 id="routine-detail-title">{t.detail.title}</h1>
        <span className={styles.badge}>{ROUTINE_STATUS_LABEL[routine.status]}</span>
      </div>

      {(hasOrigin || hasSuccessor) && (
        <div className={styles.provenanceCard}>
          <h2>{t.detail.origin}</h2>
          <div className={styles.provenanceRow}>
            {hasOrigin && (
              <div className={styles.provenanceItem}>
                <span className={styles.provenanceLabel}>{t.detail.origin}</span>
                <span className={styles.provenanceValue}>#{routine.idRoutineOrigin}</span>
              </div>
            )}
            {hasSuccessor && (
              <div className={styles.provenanceItem}>
                <span className={styles.provenanceLabel}>{t.detail.successor}</span>
                <span className={styles.provenanceValue}>#{routine.idSuccessorRoutine}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.card}>
          <h2>{t.detail.parameters}</h2>
          <div className={styles.paramList}>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>{t.detail.totalExercises}</span>
              <span className={styles.paramValue}>{routine.parameters.totalExercises}</span>
            </div>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>{t.detail.intensity}</span>
              <span className={styles.paramValue}>{routine.parameters.intensityLevel}</span>
            </div>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>Fuerza</span>
              <span className={styles.paramValue}>{routine.parameters.strengthRatio}%</span>
            </div>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>Cardio</span>
              <span className={styles.paramValue}>{routine.parameters.cardioRatio}%</span>
            </div>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>Flexibilidad</span>
              <span className={styles.paramValue}>{routine.parameters.flexibilityRatio}%</span>
            </div>
            <div className={styles.paramRow}>
              <span className={styles.paramLabel}>Grupos musculares</span>
              <span className={styles.paramValue}>
                {routine.parameters.coveredMuscleGroupIds.join(', ')}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <h2>{t.detail.composition}</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t.detail.order}</th>
                <th>Ejercicio</th>
                <th>{t.detail.sets}</th>
                <th>{t.detail.repetitions}</th>
                <th>{t.detail.rest}</th>
              </tr>
            </thead>
            <tbody>
              {routine.composition.map((entry, index) => (
                <tr key={index}>
                  <td>{entry.executionOrder}</td>
                  <td>#{entry.idExercise}</td>
                  <td>{entry.sets}</td>
                  <td>{entry.repetitions}</td>
                  <td>{entry.restSeconds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={styles.card}>
          <h2>{t.detail.structure}</h2>
          <div className={styles.blocks}>
            {routine.structure.blocks.map((block, index) => (
              <div key={index} className={styles.block}>
                <strong>Bloque {block.order}</strong> - {block.type}
                {block.blocks && block.blocks.length > 0 && (
                  <ul>
                    {block.blocks.map((nested, ni) => (
                      <li key={ni}>
                        {nested.type} #{nested.exerciseId ?? 'n/a'}
                        {nested.sets !== undefined ? ` x${nested.sets}` : ''}
                        {nested.reps !== undefined ? ` x${nested.reps}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <RoutineValidationHistory validations={validations} />
    </section>
  );
}
