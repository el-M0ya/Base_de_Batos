import { messages } from '../../i18n/messages';
import type { RoutineStatus } from '../../types/routine';
import { ROUTINE_STATUS_LOOK } from './routineStatusLook';
import { StatusBadge } from './StatusBadge';

/** Props of the routine status badge. */
export interface RoutineStatusBadgeProps {
  /** Review status of the routine (a review decision is one of them too). */
  status: RoutineStatus;
  /** Whether to show only the status icon while keeping its label accessible. */
  iconOnly?: boolean;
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
export function RoutineStatusBadge({ status, iconOnly = false }: RoutineStatusBadgeProps) {
  const { tone, icon } = ROUTINE_STATUS_LOOK[status];
  const label = messages.routineList.status[status];
  return (
    <StatusBadge tone={tone} icon={icon} iconOnly={iconOnly} ariaLabel={label}>
      {label}
    </StatusBadge>
  );
}
