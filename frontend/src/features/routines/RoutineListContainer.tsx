import { useState } from 'react';
import { useRoutines } from './useRoutines';
import type { RoutineProgramOption } from './RoutineListView';
import { RoutineListView } from './RoutineListView';

/** Provides authorized program options to the routine list. */
export interface RoutineListContainerProps {
  /** Programs supplied by an approved trainer-scoped source. */
  authorizedPrograms: RoutineProgramOption[];
  /** Opens a routine detail through the caller's navigation mechanism. */
  onOpenDetail: (routineId: string) => void;
}

/**
 * Coordinates the selected authorized program and its routine query.
 *
 * Program options are injected because the current program catalog is not
 * scoped to the authenticated trainer.
 */
export function RoutineListContainer({
  authorizedPrograms,
  onOpenDetail,
}: RoutineListContainerProps) {
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const selectedProgram =
    authorizedPrograms.length === 1
      ? authorizedPrograms[0]
      : authorizedPrograms.find((program) => program.id === selectedProgramId);
  const routinesQuery = useRoutines(selectedProgram?.id ?? null);

  return (
    <RoutineListView
      authorizedPrograms={authorizedPrograms}
      selectedProgramId={selectedProgram?.id ?? ''}
      routines={routinesQuery.data ?? []}
      isLoading={routinesQuery.isLoading}
      isError={routinesQuery.isError}
      onProgramChange={setSelectedProgramId}
      onRetry={() => void routinesQuery.refetch()}
      onOpenDetail={onOpenDetail}
    />
  );
}
