import type { ReactNode } from 'react';
import { CircleCheck, ClipboardList, Hourglass } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import { isOpenAdjustmentStatus, type AdjustmentRequest } from '../api/types';
import styles from './AdjustmentSummary.module.css';

const t = messages.adjustments.summary;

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
 * Three cards: total, pending and resolved requests.
 *
 * @remarks
 * Used by both the client and the trainer screens. "Pendientes" counts every
 * open request (pending or in progress): for the reader both mean "not
 * answered yet". Cancelled requests only count in the total. It is a
 * description list (`dl`), so screen readers announce each label with its number.
 *
 * @param props - Summary properties.
 */
export function AdjustmentSummary({ requests }: AdjustmentSummaryProps) {
  const open = requests.filter((request) => isOpenAdjustmentStatus(request.status)).length;
  const resolved = requests.filter((request) => request.status === 'RESOLVED').length;

  return (
    <dl className={styles.grid} aria-label={t.label}>
      <SummaryCard label={t.total} value={requests.length} icon={<ClipboardList size={20} />} />
      <SummaryCard
        label={t.open}
        value={open}
        icon={<Hourglass size={20} />}
        className={styles.pending}
      />
      <SummaryCard
        label={t.resolved}
        value={resolved}
        icon={<CircleCheck size={20} />}
        className={styles.resolved}
      />
    </dl>
  );
}
