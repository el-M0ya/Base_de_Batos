import type { ReactNode } from 'react';
import { CalendarClock, CalendarDays, Dumbbell, Layers, ListOrdered, Timer } from 'lucide-react';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardEmpty } from '../../../shared/components/dashboard/DashboardEmpty';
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
 * Total sets and the average rest (rounded seconds) of the routine.
 *
 * @param routine - Active routine.
 */
function routineTotals(routine: ActiveRoutine): { sets: number; averageRest: number } {
  const count = routine.exercises.length;
  if (count === 0) return { sets: 0, averageRest: 0 };
  const sets = routine.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const rest = routine.exercises.reduce((sum, exercise) => sum + exercise.restSeconds, 0);
  return { sets, averageRest: Math.round(rest / count) };
}

/**
 * Client's dashboard card: the routine assigned today, with its key numbers
 * and every exercise.
 *
 * @remarks
 * The main card of the client's home: it spans two columns on wide screens
 * and has the stronger violet glow. "Ver rutina completa" opens `/my-routine`
 * with the full training plan.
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
      link={routine === null ? undefined : { to: '/my-routine', label: t.link }}
      wide
      highlight
    >
      {routine === null ? (
        <DashboardEmpty
          title={t.emptyTitle}
          description={t.emptyDescription}
          icon={CalendarClock}
          tone="neutral"
        />
      ) : (
        <RoutineDetails routine={routine} />
      )}
    </DashboardCard>
  );
}

/** Program, name, intensity, dates, summary tiles and the exercise list. */
function RoutineDetails({ routine }: { routine: ActiveRoutine }) {
  const period = assignmentPeriod(routine);
  const totals = routineTotals(routine);

  return (
    <>
      <div className={styles.heading}>
        <div className={styles.titles}>
          <p className={styles.program}>{routine.programName}</p>
          <p className={styles.name}>{routine.name}</p>
        </div>
        <IntensityLabel intensity={routine.intensity} />
      </div>
      {period !== null && (
        <p className={styles.period}>
          <CalendarDays size={16} aria-hidden="true" />
          {period}
        </p>
      )}

      <dl className={styles.tiles} aria-label={t.tilesLabel}>
        <Tile icon={<ListOrdered size={16} />} label={t.tiles.exercises}>
          {routine.exercises.length}
        </Tile>
        <Tile icon={<Layers size={16} />} label={t.tiles.sets}>
          {totals.sets}
        </Tile>
        <Tile icon={<Timer size={16} />} label={t.tiles.rest}>
          {t.seconds(totals.averageRest)}
        </Tile>
      </dl>

      <ol className={styles.exercises} aria-label={t.exercisesLabel}>
        {routine.exercises.map((exercise) => (
          <li key={exercise.order} className={styles.exercise}>
            <span className={styles.order} aria-hidden="true">
              {exercise.order}
            </span>
            <span className={styles.exerciseName}>{exercise.name}</span>
            <span className={styles.chips}>
              <span className={styles.chip}>
                {t.setsAndRepetitions(exercise.sets, exercise.repetitions)}
              </span>
              <span className={`${styles.chip} ${styles.restChip}`}>
                {t.rest(exercise.restSeconds)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

/** One summary tile: tinted icon, small label and the value. */
function Tile({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className={styles.tile}>
      <span className={styles.tileIcon} aria-hidden="true">
        {icon}
      </span>
      <dt className={styles.tileLabel}>{label}</dt>
      <dd className={styles.tileValue}>{children}</dd>
    </div>
  );
}
