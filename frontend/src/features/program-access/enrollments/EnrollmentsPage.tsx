import { EnrollmentsView } from './EnrollmentsView';

/**
 * Route-level entry point of the client enrollment screen.
 *
 * @remarks
 * The route guard only lets administrators in; the view needs no session data.
 */
export function EnrollmentsPage() {
  return <EnrollmentsView />;
}
