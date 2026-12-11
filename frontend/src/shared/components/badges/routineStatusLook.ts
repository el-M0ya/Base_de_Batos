import { CircleCheck, CircleX, Clock, PencilLine, RefreshCw, type LucideIcon } from 'lucide-react';
import type { RoutineStatus } from '../../types/routine';
import type { BadgeTone } from './Badge';

/**
 * Color and icon of each routine status.
 *
 * @remarks
 * Pending is lavender (`info`), as frontend_models/routine-assignment draws it.
 * Shared by `RoutineStatusBadge` and the review summary cards, so a status
 * reads the same in a badge and in a count.
 */
export const ROUTINE_STATUS_LOOK: Record<RoutineStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  APPROVED: { tone: 'success', icon: CircleCheck },
  PENDING_REVIEW: { tone: 'info', icon: Clock },
  REJECTED: { tone: 'error', icon: CircleX },
  DRAFT: { tone: 'neutral', icon: PencilLine },
  REPLACED: { tone: 'neutral', icon: RefreshCw },
};
