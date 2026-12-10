import { Ban, CircleCheck, Clock, LoaderCircle, type LucideIcon } from 'lucide-react';
import type { BadgeTone } from '../../../shared/components/badges/Badge';
import { StatusBadge } from '../../../shared/components/badges/StatusBadge';
import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentStatus } from '../api/types';

/** Color and icon of each status. */
const STATUS_LOOK: Record<AdjustmentStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  PENDING: { tone: 'warning', icon: Clock },
  IN_PROGRESS: { tone: 'info', icon: LoaderCircle },
  RESOLVED: { tone: 'success', icon: CircleCheck },
  CANCELLED: { tone: 'neutral', icon: Ban },
};

/** Props of the status badge. */
export interface AdjustmentStatusBadgeProps {
  /** Status to display. */
  status: AdjustmentStatus;
}

/**
 * Status of an adjustment request, e.g. "Pendiente" with an amber clock.
 *
 * @remarks
 * Same look as the routine statuses (frontend_models/routine-assignment). The
 * label is always written, so the status is readable without telling colors
 * apart.
 *
 * @param props - Badge properties.
 */
export function AdjustmentStatusBadge({ status }: AdjustmentStatusBadgeProps) {
  const { tone, icon } = STATUS_LOOK[status];
  return (
    <StatusBadge tone={tone} icon={icon}>
      {messages.adjustments.status[status]}
    </StatusBadge>
  );
}
