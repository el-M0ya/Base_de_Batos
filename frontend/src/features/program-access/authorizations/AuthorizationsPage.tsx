import { AuthorizationsView } from './AuthorizationsView';

/**
 * Route-level entry point of the trainer authorization screen.
 *
 * @remarks
 * The route guard only lets administrators in; the view needs no session data.
 */
export function AuthorizationsPage() {
  return <AuthorizationsView />;
}
