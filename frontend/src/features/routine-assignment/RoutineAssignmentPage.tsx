import { useAuth } from '../../shared/auth/useAuth';
import { staffRoleOf } from '../../shared/types/roles';
import { RoutineAssignmentView } from './RoutineAssignmentView';

/**
 * Route-level entry point of the routine assignment screen.
 *
 * @remarks
 * The route guard lets administrators and trainers in; the page passes the
 * session's role down so trainers only work with their authorized programs.
 */
export function RoutineAssignmentPage() {
  const { user } = useAuth();
  return <RoutineAssignmentView role={staffRoleOf(user?.role)} />;
}
