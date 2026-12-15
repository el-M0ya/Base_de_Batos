import { SlidersHorizontal } from 'lucide-react';
import { DashboardCard } from '../../../shared/components/dashboard/DashboardCard';
import { dashboardCardStatus } from '../../../shared/components/dashboard/dashboardCardStatus';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentRequest } from '../api/types';
import { useClientAdjustments } from '../api/useAdjustments';
import { AdjustmentStatusBadge } from '../components/AdjustmentStatusBadge';
import styles from './LatestAdjustmentCard.module.css';

const t = messages.dashboard.latestAdjustment;

/** Props of `LatestAdjustmentCard`. */
export interface LatestAdjustmentCardProps {
  /** Authenticated client. */
  clientId: string;
}

/**
 * The most recent request, by request date.
 *
 * @param requests - The client's requests, in any order.
 * @returns The latest request, or `undefined` when there are none.
 */
function latestRequest(requests: readonly AdjustmentRequest[]): AdjustmentRequest | undefined {
  return requests.reduce<AdjustmentRequest | undefined>(
    (latest, request) =>
      latest === undefined || request.requestDate > latest.requestDate ? request : latest,
    undefined,
  );
}

/**
 * Client's dashboard card: status of their latest adjustment request.
 *
 * @remarks
 * Shares its query with the "Ajustes de rutina" screen. Like the trainer's
 * card, it only has data in mock mode until the backend implements the
 * adjustment endpoints (E8-07). Both the content and the empty state link to
 * that screen, where the client follows or creates requests.
 *
 * @param props - Card props.
 */
export function LatestAdjustmentCard({ clientId }: LatestAdjustmentCardProps) {
  const query = useClientAdjustments(clientId);
  const latest = latestRequest(query.data ?? []);

  return (
    <DashboardCard
      title={t.title}
      icon={<SlidersHorizontal />}
      status={dashboardCardStatus(query)}
      onRetry={() => void query.refetch()}
      link={{ to: '/adjustments', label: latest === undefined ? t.request : t.link }}
    >
      {latest === undefined ? (
        <p className={styles.muted}>{t.empty}</p>
      ) : (
        <div className={styles.details}>
          <div className={styles.heading}>
            <span className={styles.routine}>{latest.routineName}</span>
            <AdjustmentStatusBadge status={latest.status} />
          </div>
          <p className={styles.muted}>{t.sent(formatDate(latest.requestDate))}</p>
          <p className={styles.muted}>
            {t.handledBy} <strong className={styles.trainer}>{latest.trainerName}</strong>
          </p>
        </div>
      )}
    </DashboardCard>
  );
}
