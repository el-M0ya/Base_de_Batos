import { useAuth } from '../../../shared/auth/useAuth';
import { staffRoleOf } from '../../../shared/types/roles';
import { EnrollmentsView } from './EnrollmentsView';

/**
 * Route-level entry point of the client enrollment screen.
 *
 * @remarks
 * The route guard lets administrators and trainers in; the page passes the
 * session's role down so trainers only enroll clients in their authorized
 * programs.
 */
export function EnrollmentsPage() {
  const { user } = useAuth();
  return <EnrollmentsView role={staffRoleOf(user?.role)} />;
}
