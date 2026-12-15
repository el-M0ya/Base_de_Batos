import { useState } from 'react';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { useAccountNames } from '../../../shared/hooks/useAccountNames';
import { messages } from '../../../shared/i18n/messages';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useRoutinesForPrograms } from '../api/useRoutines';
import {
  countRoutinesByStatus,
  routinesOfProgram,
  visibleRoutines,
  type RoutineStatusFilter,
} from './routineListFilter';
import { RoutineListView } from './RoutineListView';

/**
 * Loads the routines of every authorized program and applies the program and status filters.
 */
export function RoutineListContainer() {
  // Empty string = all programs.
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<RoutineStatusFilter>('ALL');
  const programsQuery = useAuthorizedRoutinePrograms();
  const authorizedPrograms = programsQuery.data ?? [];
  const routinesQuery = useRoutinesForPrograms(authorizedPrograms.map((program) => program.id));
  const programRoutines = routinesOfProgram(routinesQuery.data, selectedProgramId);
  const creatorNames = useAccountNames(
    routinesQuery.data.map((routine) => routine.idTrainerCreator),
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
      selectedStatus={selectedStatus}
      routines={visibleRoutines(programRoutines, selectedStatus)}
      totalCount={programRoutines.length}
      statusCounts={countRoutinesByStatus(programRoutines)}
      creatorNames={creatorNames}
      isLoading={routinesQuery.isLoading}
      isError={routinesQuery.isError}
      onProgramChange={setSelectedProgramId}
      onStatusChange={setSelectedStatus}
      onRetry={routinesQuery.refetch}
    />
  );
}
