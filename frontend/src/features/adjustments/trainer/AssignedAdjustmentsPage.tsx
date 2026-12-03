import { useAuth } from '../../../shared/auth/useAuth';
import { AssignedAdjustmentsView } from './AssignedAdjustmentsView';

/**
 * Route-level entry point of the trainer adjustment screen.
 *
 * @remarks
 * Same split as `ClientAdjustmentsPage`: the page reads the session and the
 * view receives a plain trainer id. The route guard only lets trainers in.
 */
export function AssignedAdjustmentsPage() {
  const { user } = useAuth();
  if (user === null) return null;
  return <AssignedAdjustmentsView trainerId={user.id} />;
}
