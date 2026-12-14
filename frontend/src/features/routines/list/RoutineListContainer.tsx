import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import { useAuthorizedRoutinePrograms, useRoutinesForPrograms } from '../api/useRoutines';
import { RoutineListView } from './RoutineListView';

/**
 * Loads the routines of every authorized program and applies the optional program filter.
 */
export function RoutineListContainer() {
  // Empty string = all programs.
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const navigate = useNavigate();
  const programsQuery = useAuthorizedRoutinePrograms();
  const authorizedPrograms = programsQuery.data ?? [];
  const routinesQuery = useRoutinesForPrograms(authorizedPrograms.map((program) => program.id));
  const routines =
    selectedProgramId === ''
      ? routinesQuery.data
      : routinesQuery.data.filter(
          (routine) => String(routine.idWorkoutProgram) === selectedProgramId,
        );

  if (programsQuery.isLoading) {
    return <LoadingState message={messages.routineList.loadingPrograms} />;
  }

  if (programsQuery.isError) {
    return (
      <ErrorState
        onRetry={() => void programsQuery.refetch()}
        isRetrying={programsQuery.isFetching}
      />
    );
  }

  return (
    <RoutineListView
      authorizedPrograms={authorizedPrograms}
      selectedProgramId={selectedProgramId}
      routines={routines}
      isLoading={routinesQuery.isLoading}
      isError={routinesQuery.isError}
      onProgramChange={setSelectedProgramId}
      onRetry={routinesQuery.refetch}
      onOpenDetail={(routineId) => navigate(`/routines/${encodeURIComponent(routineId)}`)}
    />
  );
}
