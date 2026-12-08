import { useAuth } from '../../../shared/auth/useAuth';
import { ClientAdjustmentsView } from './ClientAdjustmentsView';

/**
 * Route-level entry point of the client adjustment screen.
 *
 * @remarks
 * Reads the authenticated user and passes its id down, so the view and the
 * hooks receive a plain id and stay easy to test. The route guard only lets
 * clients in, so `user` is always present here.
 */
export function ClientAdjustmentsPage() {
  const { user } = useAuth();
  if (user === null) return null;
  return <ClientAdjustmentsView clientId={user.id} />;
}
