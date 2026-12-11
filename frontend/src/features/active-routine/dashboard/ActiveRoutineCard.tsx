import { Dumbbell } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { ActiveRoutine } from '../../../shared/types/activeRoutine';
import { useActiveRoutine } from '../../../shared/hooks/useActiveRoutine';
import styles from './ActiveRoutineCard.module.css';

const t = messages.dashboard.activeRoutine;

/** Props of `ActiveRoutineCard`. */
export interface ActiveRoutineCardProps {
  /** Authenticated client. */
  clientId: string;
}

/**
 * "Desde el 2 dic 2026 · Sin fecha de fin", or `null` when the assignment
 * dates are unknown.
 *
 * @param routine - Active routine.
 */
function assignmentPeriod(routine: ActiveRoutine): string | null {
  if (routine.startDate === null) return null;
  const end = routine.endDate === null ? t.noEnd : t.until(formatDate(routine.endDate));
  return `${t.since(formatDate(routine.startDate))} · ${end}`;
}

/**
 * Client's dashboard card: the routine assigned today, with every exercise.
 *
 * @remarks
 * Clients have no other page that shows their routine, so the card lists the
 * whole composition. It spans two columns on wide screens.
 *
 * @param props - Card props.
 */
export function ActiveRoutineCard({ clientId }: ActiveRoutineCardProps) {
  const query = useActiveRoutine(clientId);
  const routine = query.data ?? null;

  return (
    <DashboardCard
      title={t.title}
      icon={<Dumbbell />}
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      wide
    >
      {routine === null ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{t.emptyTitle}</p>
          <p>{t.emptyDescription}</p>
        </div>
      ) : (
        <RoutineDetails routine={routine} />
      )}
    </DashboardCard>
  );
}

/** Program, intensity, exercise list and assignment dates. */
function RoutineDetails({ routine }: { routine: ActiveRoutine }) {
  const period = assignmentPeriod(routine);

  return (
    <div className={styles.details}>
      <div className={styles.heading}>
        <span className={styles.program}>{routine.programName}</span>
        <span className={styles.routineChip}>{t.routine(routine.routineId)}</span>
      </div>
      <p className={styles.summary}>
        {t.summary(t.intensity[routine.intensity], routine.exercises.length)}
      </p>

      <ol className={styles.exercises} aria-label={t.exercisesLabel}>
        {routine.exercises.map((exercise) => (
          <li key={exercise.order} className={styles.exercise}>
            <span className={styles.order} aria-hidden="true">
              {exercise.order}
            </span>
            <span className={styles.name}>{exercise.name}</span>
            <span className={styles.chips}>
              <span className={styles.chip}>
                {t.setsAndRepetitions(exercise.sets, exercise.repetitions)}
              </span>
              <span className={styles.chip}>{t.rest(exercise.restSeconds)}</span>
            </span>
          </li>
        ))}
      </ol>

      {period !== null && <p className={styles.period}>{period}</p>}
    </div>
  );
}
