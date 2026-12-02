import type { ReactNode } from 'react';
import { CircleCheck, CircleX, ClipboardList, Hourglass, RefreshCw } from 'lucide-react';
import { messages } from '../../shared/i18n/messages';
import { ADJUSTMENT_STATUSES, type AdjustmentRequest, type AdjustmentStatus } from './types';
import styles from './AdjustmentSummary.module.css';

const t = messages.adjustments.summary;

/** Icon and color class of each status card. */
const STATUS_STYLE: Record<AdjustmentStatus, { icon: ReactNode; className: string | undefined }> = {
  PENDING: { icon: <Hourglass size={20} />, className: styles.pending },
  IN_PROGRESS: { icon: <RefreshCw size={20} />, className: styles.inProgress },
  RESOLVED: { icon: <CircleCheck size={20} />, className: styles.resolved },
  CANCELLED: { icon: <CircleX size={20} />, className: styles.cancelled },
};

/** Props of the summary cards. */
export interface AdjustmentSummaryProps {
  /** Requests to count. */
  requests: readonly AdjustmentRequest[];
}

/** Props of one summary card. */
interface SummaryCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  className?: string | undefined;
}

/**
 * One card: label, count and a decorative icon.
 *
 * @remarks
 * Inside a `dl` a group may only hold `dt` and `dd`, so the icon lives in the `dd`.
 */
function SummaryCard({ label, value, icon, className }: SummaryCardProps) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(' ')}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>
        {value}
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      </dd>
    </div>
  );
}

/**
 * Row of cards with the total number of requests and the count per status.
 *
 * @remarks
 * Used by both the client and the trainer screens. It is a description list
 * (`dl`), so screen readers announce each label with its number.
 *
 * @param props - Summary properties.
 */
export function AdjustmentSummary({ requests }: AdjustmentSummaryProps) {
  const countByStatus = (status: AdjustmentStatus) =>
    requests.filter((request) => request.status === status).length;

  return (
    <dl className={styles.grid} aria-label={t.label}>
      <SummaryCard label={t.total} value={requests.length} icon={<ClipboardList size={20} />} />
      {ADJUSTMENT_STATUSES.map((status) => (
        <SummaryCard
          key={status}
          label={t.byStatus[status]}
          value={countByStatus(status)}
          icon={STATUS_STYLE[status].icon}
          className={STATUS_STYLE[status].className}
        />
      ))}
    </dl>
  );
}
