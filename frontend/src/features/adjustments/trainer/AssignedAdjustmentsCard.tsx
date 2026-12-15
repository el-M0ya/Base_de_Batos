import { SlidersHorizontal } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardEmpty } from '../../../shared/components/dashboard/DashboardEmpty';
import { DashboardRow } from '../../../shared/components/dashboard/DashboardRow';
import { DashboardRowList } from '../../../shared/components/dashboard/DashboardRowList';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { Avatar } from '../../../shared/components/identity/Avatar';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { isOpenAdjustmentStatus, type AdjustmentRequest } from '../api/types';
import { useTrainerAdjustments } from '../api/useAdjustments';
import { AdjustmentStatusBadge } from '../components/AdjustmentStatusBadge';

const t = messages.dashboard.assignedAdjustments;

/** How many requests the card lists; the rest wait in "Ajustes asignados". */
const SHOWN_REQUESTS = 3;

/**
 * Open requests (pending or in progress), oldest first.
 *
 * @param requests - The trainer's requests, in any order.
 */
function openRequests(requests: readonly AdjustmentRequest[]): AdjustmentRequest[] {
  return requests
    .filter((request) => isOpenAdjustmentStatus(request.status))
    .sort((first, second) => first.requestDate.localeCompare(second.requestDate));
}

/** Props of `AssignedAdjustmentsCard`. */
export interface AssignedAdjustmentsCardProps {
  /** Authenticated trainer. */
  trainerId: string;
}

/**
 * Dashboard card of a trainer: how many adjustment requests addressed to them
 * are still open, and the ones that have waited the longest.
 *
 * @remarks
 * Shares its query with the "Ajustes asignados" screen, so both stay in sync.
 * Until the backend implements the adjustment endpoints (E8-07), it only has
 * data in mock mode and shows its error state against the real backend.
 *
 * @param props - Card props.
 */
export function AssignedAdjustmentsCard({ trainerId }: AssignedAdjustmentsCardProps) {
  const query = useTrainerAdjustments(trainerId);
  const open = openRequests(query.data ?? []);

  return (
    <DashboardCard
      title={t.title}
      icon={<SlidersHorizontal />}
      accent="var(--color-warning)"
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={open.length > 0 ? { to: '/assigned-adjustments', label: t.link } : undefined}
    >
      {open.length === 0 ? (
        <DashboardEmpty title={t.empty} description={t.emptyDescription} />
      ) : (
        <>
          <DashboardStat value={open.length} label={t.count(open.length)} />
          <DashboardRowList label={t.listLabel}>
            {open.slice(0, SHOWN_REQUESTS).map((request) => (
              <DashboardRow
                key={request.id}
                to="/assigned-adjustments"
                leading={<Avatar />}
                title={request.clientName}
                meta={t.requestedOn(request.routineName, formatDate(request.requestDate))}
                trailing={<AdjustmentStatusBadge status={request.status} />}
              />
            ))}
          </DashboardRowList>
        </>
      )}
    </DashboardCard>
  );
}
