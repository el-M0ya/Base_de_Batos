import { NotebookPen, WandSparkles } from 'lucide-react';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { ROUTINE_STATUS_LOOK } from '../../../shared/components/badges/routineStatusLook';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardEmpty } from '../../../shared/components/dashboard/DashboardEmpty';
import { DashboardRow } from '../../../shared/components/dashboard/DashboardRow';
import { DashboardRowList } from '../../../shared/components/dashboard/DashboardRowList';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineStatus } from '../../../shared/types/routine';
import { useMyRoutines } from '../api/useRoutines';
import { countRoutines, newestRoutines } from './routineCounts';
import styles from './MyRoutinesCard.module.css';

const t = messages.dashboard.myRoutines;

/** How many recent routines the card lists. */
const SHOWN_ROUTINES = 3;

/**
 * Dashboard card of a trainer who generates routines: how many are waiting,
 * approved or rejected, and the newest ones.
 *
 * @remarks
 * Shares its query with "Mis rutinas" (`listByCreator`). Without routines it
 * invites the trainer to generate the first one.
 */
export function MyRoutinesCard() {
  const query = useMyRoutines();
  const programs = useAuthorizedRoutinePrograms();
  const routines = query.data ?? [];
  const counts = countRoutines(routines);
  const programNames = new Map((programs.data ?? []).map((program) => [program.id, program.name]));

  return (
    <DashboardCard
      title={t.title}
      icon={<NotebookPen />}
      accent="var(--color-primary)"
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={
        routines.length === 0
          ? { to: '/generate-routine', label: t.generate }
          : { to: '/routines/creator', label: t.link }
      }
    >
      {routines.length === 0 ? (
        <DashboardEmpty
          title={t.empty}
          description={t.emptyDescription}
          icon={WandSparkles}
          tone="neutral"
        />
      ) : (
        <>
          <dl className={styles.counters} aria-label={t.countersLabel}>
            <Counter status="PENDING_REVIEW" label={t.pending} value={counts.pending} />
            <Counter status="APPROVED" label={t.approved} value={counts.approved} />
            <Counter status="REJECTED" label={t.rejected} value={counts.rejected} />
          </dl>
          <DashboardRowList label={t.listLabel}>
            {newestRoutines(routines, SHOWN_ROUTINES).map((routine) => (
              <DashboardRow
                key={routine.id}
                to={`/routines/${routine.id}`}
                leading={<ProgramIcon programId={routine.idWorkoutProgram} />}
                eyebrow={
                  programNames.get(routine.idWorkoutProgram) ??
                  messages.routineDetail.programReference(String(routine.idWorkoutProgram))
                }
                title={routine.name}
                meta={t.createdOn(formatDate(routine.creationDate))}
                trailing={<RoutineStatusBadge status={routine.status} hideLabel />}
              />
            ))}
          </DashboardRowList>
        </>
      )}
    </DashboardCard>
  );
}

/** One status counter: tinted icon, number and label, in the status color. */
function Counter({
  status,
  label,
  value,
}: {
  status: RoutineStatus;
  label: string;
  value: number;
}) {
  const { tone, icon: Icon } = ROUTINE_STATUS_LOOK[status];
  return (
    <div className={`${styles.counter} ${styles[tone]}`}>
      <span className={styles.counterIcon} aria-hidden="true">
        <Icon size={16} />
      </span>
      <dt className={styles.counterLabel}>{label}</dt>
      <dd className={styles.counterValue}>{value}</dd>
    </div>
  );
}
