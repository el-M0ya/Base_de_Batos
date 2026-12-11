import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import { useAuthorizedRoutinePrograms, useRoutines } from '../api/useRoutines';
import { RoutineListView } from './RoutineListView';

/**
 * Coordinates the selected authorized program and its routine query.
 */
export function RoutineListContainer() {
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const navigate = useNavigate();
  const programsQuery = useAuthorizedRoutinePrograms();
  const authorizedPrograms = programsQuery.data ?? [];
  const selectedProgram =
    authorizedPrograms.length === 1
      ? authorizedPrograms[0]
      : authorizedPrograms.find((program) => String(program.id) === selectedProgramId);
  const routinesQuery = useRoutines(selectedProgram?.id ?? null);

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
      selectedProgramId={selectedProgram ? String(selectedProgram.id) : ''}
      routines={routinesQuery.data ?? []}
      isLoading={routinesQuery.isLoading}
      isError={routinesQuery.isError}
      onProgramChange={setSelectedProgramId}
      onRetry={() => void routinesQuery.refetch()}
      onOpenDetail={(routineId) => navigate(`/routines/${encodeURIComponent(routineId)}`)}
    />
  );
}
