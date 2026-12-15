import { ClipboardCheck } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { messages } from '../../../shared/i18n/messages';
import { usePendingReviews } from '../api/useRoutineReview';

const t = messages.dashboard.pendingReviews;

/**
 * Dashboard card of a room chief: how many routines wait for their review.
 *
 * @remarks
 * Uses the same query as the review screen (`GET /routines/pending-review`),
 * which only returns routines of programs the user may validate, so the
 * count matches what "Revisión de rutinas" shows.
 */
export function PendingReviewsCard() {
  const query = usePendingReviews();
  const count = query.data?.length ?? 0;

  return (
    <DashboardCard
      title={t.title}
      icon={<ClipboardCheck />}
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={count > 0 ? { to: '/routines/review', label: t.link } : undefined}
    >
      {count > 0 ? <DashboardStat value={count} label={t.count(count)} /> : <p>{t.empty}</p>}
    </DashboardCard>
  );
}
