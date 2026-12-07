import { messages } from '../../../shared/i18n/messages';
import type { RoutineStatus } from '../../../shared/types/routine';
import styles from './RoutineStatusBadge.module.css';

/** CSS class that gives each status its color. */
const STATUS_CLASS: Record<RoutineStatus, string | undefined> = {
  APPROVED: styles.approved,
  PENDING_REVIEW: styles.pending,
  REJECTED: styles.rejected,
  DRAFT: styles.neutral,
  REPLACED: styles.neutral,
};

/** Props of the status badge. */
export interface RoutineStatusBadgeProps {
  /** Review status of the routine. */
  status: RoutineStatus;
}

/**
 * Colored pill with a routine's review status (green, lavender, red or gray).
 *
 * @remarks
 * Any status can be assigned, so the badge is how the administrator notices a
 * pending or rejected routine. The label is always written, so the status is
 * readable without telling colors apart.
 *
 * @param props - Badge properties.
 */
export function RoutineStatusBadge({ status }: RoutineStatusBadgeProps) {
  const className = [styles.badge, STATUS_CLASS[status]].filter(Boolean).join(' ');
  return <span className={className}>{messages.routineList.status[status]}</span>;
}
