import { SlidersHorizontal } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { messages } from '../../../shared/i18n/messages';
import { isOpenAdjustmentStatus } from '../api/types';
import { useTrainerAdjustments } from '../api/useAdjustments';

const t = messages.dashboard.assignedAdjustments;

/** Props of `AssignedAdjustmentsCard`. */
export interface AssignedAdjustmentsCardProps {
  /** Authenticated trainer. */
  trainerId: string;
}

/**
 * Dashboard card of a trainer: how many adjustment requests addressed to them
 * are still open (pending or in progress).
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
  const count = (query.data ?? []).filter((request) =>
    isOpenAdjustmentStatus(request.status),
  ).length;

  return (
    <DashboardCard
      title={t.title}
      icon={<SlidersHorizontal />}
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={count > 0 ? { to: '/assigned-adjustments', label: t.link } : undefined}
    >
      {count > 0 ? <DashboardStat value={count} label={t.count(count)} /> : <p>{t.empty}</p>}
    </DashboardCard>
  );
}
