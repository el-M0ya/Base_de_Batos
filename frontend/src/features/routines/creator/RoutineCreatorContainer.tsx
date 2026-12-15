import { useAuth } from '../../../shared/auth/useAuth';
import { useAccountNames } from '../../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useMyRoutines } from '../api/useRoutines';
import { RoutineCreatorView } from './RoutineCreatorView';

/** Coordinates the creator's routine list data and passes it to the presentational view. */
export function RoutineCreatorContainer() {
  const { user } = useAuth();
  const routinesQuery = useMyRoutines();
  const routines = routinesQuery.data ?? [];
  const creatorNames = useAccountNames(routines.map((routine) => routine.idTrainerCreator));
  const programsQuery = useAuthorizedRoutinePrograms();
  const programNames = new Map(
    (programsQuery.data ?? []).map((program) => [program.id, program.name]),
  );

  return (
    <RoutineCreatorView
      routines={routines}
      creatorNames={creatorNames}
      programNames={programNames}
      isLoading={routinesQuery.isLoading}
      hasLoadError={routinesQuery.error !== null && routinesQuery.error !== undefined}
      canCreate={user?.role === 'trainer' && user?.capabilities.can_generate === true}
    />
  );
}
