import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentStatus } from '../api/types';
import styles from './AdjustmentStatusBadge.module.css';

/** CSS class that gives each status its color. */
const STATUS_CLASS: Record<AdjustmentStatus, string | undefined> = {
  PENDING: styles.pending,
  IN_PROGRESS: styles.inProgress,
  RESOLVED: styles.resolved,
  CANCELLED: styles.cancelled,
};

/** Props of the status badge. */
export interface AdjustmentStatusBadgeProps {
  /** Status to display. */
  status: AdjustmentStatus;
}

/**
 * Colored pill showing the status of an adjustment request.
 *
 * @remarks
 * The color only reinforces the text: the label is always written, so the
 * status is readable without telling colors apart.
 *
 * @param props - Badge properties.
 */
export function AdjustmentStatusBadge({ status }: AdjustmentStatusBadgeProps) {
  const className = [styles.badge, STATUS_CLASS[status]].filter(Boolean).join(' ');
  return <span className={className}>{messages.adjustments.status[status]}</span>;
}
