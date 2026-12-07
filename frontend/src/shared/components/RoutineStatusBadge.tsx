import { CircleCheck, CircleX, Clock, PencilLine, RefreshCw, type LucideIcon } from 'lucide-react';
import { messages } from '../i18n/messages';
import type { RoutineStatus } from '../types/routine';
import type { BadgeTone } from './Badge';
import { StatusBadge } from './StatusBadge';

/**
 * Color and icon of each status.
 *
 * @remarks
 * Pending is lavender (`info`), as frontend_models/routine-assignment draws it.
 */
const STATUS_LOOK: Record<RoutineStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  APPROVED: { tone: 'success', icon: CircleCheck },
  PENDING_REVIEW: { tone: 'info', icon: Clock },
  REJECTED: { tone: 'error', icon: CircleX },
  DRAFT: { tone: 'neutral', icon: PencilLine },
  REPLACED: { tone: 'neutral', icon: RefreshCw },
};

/** Props of the routine status badge. */
export interface RoutineStatusBadgeProps {
  /** Review status of the routine (a review decision is one of them too). */
  status: RoutineStatus;
}

/**
 * Review status of a routine, e.g. "Aprobada" with a green check.
 *
 * @remarks
 * In `shared/` because several features show routine statuses: the routine
 * list, the validation history and the assignment screen.
 *
 * @param props - Badge properties.
 */
export function RoutineStatusBadge({ status }: RoutineStatusBadgeProps) {
  const { tone, icon } = STATUS_LOOK[status];
  return (
    <StatusBadge tone={tone} icon={icon}>
      {messages.routineList.status[status]}
    </StatusBadge>
  );
}
