import { ClipboardCheck } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardEmpty } from '../../../shared/components/dashboard/DashboardEmpty';
import { DashboardRow } from '../../../shared/components/dashboard/DashboardRow';
import { DashboardRowList } from '../../../shared/components/dashboard/DashboardRowList';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineSummary } from '../../../shared/types/routine';
import { usePendingReviews } from '../api/useRoutineReview';

const t = messages.dashboard.pendingReviews;

/** How many routines the card lists; the rest wait in "Revisión de rutinas". */
const SHOWN_ROUTINES = 3;

/**
 * The routines that have waited the longest, oldest first.
 *
 * @param routines - Pending routines, in any order.
 */
function longestWaiting(routines: readonly RoutineSummary[]): RoutineSummary[] {
  return [...routines]
    .sort((first, second) => first.creationDate.localeCompare(second.creationDate))
    .slice(0, SHOWN_ROUTINES);
}

/**
 * Dashboard card of a room chief: how many routines wait for their review,
 * and the ones that have waited the longest.
 *
 * @remarks
 * Uses the same query as the review screen (`GET /routines/pending-review`),
 * which only returns routines of programs the user may validate, so the
 * count matches what "Revisión de rutinas" shows. Program names come from the
 * trainer's authorized programs; until they load, rows say "Programa #id".
 */
export function PendingReviewsCard() {
  const query = usePendingReviews();
  const programs = useAuthorizedRoutinePrograms();
  const routines = query.data ?? [];
  const programNames = new Map((programs.data ?? []).map((program) => [program.id, program.name]));

  return (
    <DashboardCard
      title={t.title}
      icon={<ClipboardCheck />}
      accent="var(--color-info)"
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={routines.length > 0 ? { to: '/routines/review', label: t.link } : undefined}
    >
      {routines.length === 0 ? (
        <DashboardEmpty title={t.empty} description={t.emptyDescription} />
      ) : (
        <>
          <DashboardStat value={routines.length} label={t.count(routines.length)} />
          <DashboardRowList label={t.listLabel}>
            {longestWaiting(routines).map((routine) => (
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
              />
            ))}
          </DashboardRowList>
        </>
      )}
    </DashboardCard>
  );
}
