import { Badge } from '../../../shared/components/badges/Badge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { routineName } from '../../../shared/i18n/routineName';
import { plural } from '../../../shared/i18n/plural';
import { CompositionBar } from './CompositionBar';
import type { Rep01Result } from '../api/types';
import styles from './ProgramRoutineCard.module.css';

/** Props for the routine card. */
export interface ProgramRoutineCardProps {
  routine: Rep01Result & { routineName?: string | null };
  programId: number;
  muscleGroupNames: string[];
}

/**
 * Card for a single routine in REP-01.
 *
 * @remarks
 * Vertical list layout (single column), calm colors.
 * One colored element per line:
 *   Line 1: Program icon + routine name + status badge
 *   Line 2: Trainer + date
 *   Line 3: Intensity label + exercise count
 *   Line 4: Composition bar + legend
 *   Line 5: Muscle group badges (max 3 + "+n")
 */
export function ProgramRoutineCard({
  routine,
  programId,
  muscleGroupNames,
}: ProgramRoutineCardProps) {
  const displayName = routineName(routine.routineName, routine.idRoutine);
  const exerciseCountText = plural(routine.totalExercises, {
    one: 'ejercicio',
    other: 'ejercicios',
  });
  const muscleGroupsToShow = muscleGroupNames.slice(0, 3);
  const remainingCount = muscleGroupNames.length - 3;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <ProgramIcon programId={programId} size="small" />
        <h3 className={styles.title}>{displayName}</h3>
        <Badge tone={routine.status === 'APPROVED' ? 'success' : 'warning'} compact>
          {routine.status}
        </Badge>
      </header>

      <dl className={styles.details}>
        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>Creada por</dt>
          <dd className={styles.detailValue}>
            {routine.trainerName} · {formatDate(routine.creationDate)}
          </dd>
        </div>

        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>Intensidad</dt>
          <dd className={styles.detailValue}>
            <div className={styles.intensityRow}>
              <IntensityLabel intensity={routine.intensityLevel} />
              <span>{exerciseCountText}</span>
            </div>
          </dd>
        </div>

        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>Composición</dt>
          <dd className={styles.detailValue}>
            <CompositionBar
              strength={routine.strengthRatio}
              cardio={routine.cardioRatio}
              flexibility={routine.flexibilityRatio}
            />
          </dd>
        </div>

        {muscleGroupsToShow.length > 0 && (
          <div className={styles.detailRow}>
            <dt className={styles.detailLabel}>Grupos musculares</dt>
            <dd className={styles.detailValue}>
              <div className={styles.muscleGroupBadges}>
                {muscleGroupsToShow.map((name, index) => (
                  <Badge key={index} tone="info" dot={false} compact>
                    {name}
                  </Badge>
                ))}
                {remainingCount > 0 && (
                  <Badge tone="info" dot={false} compact>
                    +{remainingCount}
                  </Badge>
                )}
              </div>
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
}
