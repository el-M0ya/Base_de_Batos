import { Badge } from '../../../shared/components/badges/Badge';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { messages } from '../../../shared/i18n/messages';
import { routineName } from '../../../shared/i18n/routineName';
import { plural } from '../../../shared/i18n/plural';
import { CompositionBar } from './CompositionBar';
import type { Rep01Result } from '../api/types';
import styles from './ProgramRoutineCard.module.css';

const t = messages.reports.rep01.card;

/** Muscle groups shown before collapsing the rest into "+n". */
const MAX_MUSCLE_GROUPS = 3;

/** Props for the routine card. */
export interface ProgramRoutineCardProps {
  routine: Rep01Result;
  programId: number;
  /** Muscle group names by id (as a string), from the catalog. */
  muscleGroupMap: Map<string, string>;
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
 *   Line 5: The routine's muscle groups (max 3 + "+n")
 */
export function ProgramRoutineCard({
  routine,
  programId,
  muscleGroupMap,
}: ProgramRoutineCardProps) {
  const displayName = routineName(routine.routineName, routine.idRoutine);
  const exerciseCountText = `${routine.totalExercises} ${plural(routine.totalExercises, {
    one: t.exercise,
    other: t.exercises,
  })}`;
  const muscleGroupNames = routine.coveredMuscleGroupIds.map(
    (id) => muscleGroupMap.get(String(id)) ?? `#${id}`,
  );
  const muscleGroupsToShow = muscleGroupNames.slice(0, MAX_MUSCLE_GROUPS);
  const remainingCount = muscleGroupNames.length - MAX_MUSCLE_GROUPS;

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <ProgramIcon programId={programId} size="small" />
        <h3 className={styles.title}>{displayName}</h3>
        <RoutineStatusBadge status={routine.status} />
      </header>

      <dl className={styles.details}>
        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>{t.createdBy}</dt>
          <dd className={styles.detailValue}>
            {routine.trainerName} · {formatDate(routine.creationDate)}
          </dd>
        </div>

        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>{t.intensity}</dt>
          <dd className={styles.detailValue}>
            <div className={styles.intensityRow}>
              <IntensityLabel intensity={routine.intensityLevel} />
              <span>{exerciseCountText}</span>
            </div>
          </dd>
        </div>

        <div className={styles.detailRow}>
          <dt className={styles.detailLabel}>{t.composition}</dt>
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
            <dt className={styles.detailLabel}>{t.muscleGroups}</dt>
            <dd className={styles.detailValue}>
              <div className={styles.muscleGroupBadges}>
                {muscleGroupsToShow.map((name) => (
                  <Badge key={name} tone="info" dot={false} compact>
                    {name}
                  </Badge>
                ))}
                {remainingCount > 0 && (
                  <Badge tone="info" dot={false} compact>
                    {t.moreGroups(remainingCount)}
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
