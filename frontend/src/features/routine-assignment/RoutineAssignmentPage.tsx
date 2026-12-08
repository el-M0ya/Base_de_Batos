import { RoutineAssignmentView } from './RoutineAssignmentView';

/**
 * Route-level entry point of the routine assignment screen.
 *
 * @remarks
 * The route guard only lets administrators in; the view needs no session data.
 */
export function RoutineAssignmentPage() {
  return <RoutineAssignmentView />;
}
