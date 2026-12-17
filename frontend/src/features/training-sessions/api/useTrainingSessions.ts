import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { getTrainingSessionApi } from './trainingSessionApiSelector';
import type { TrainingSession, TrainingSessionInput } from './types';

type AssignmentId = string | number | null | undefined;

/** Normalizes an assignment identifier for cache keys and API calls. */
function normalizeAssignmentId(assignmentId: AssignmentId): string | null {
  if (typeof assignmentId === 'string') {
    const normalized = assignmentId.trim();
    return normalized.length > 0 ? normalized : null;
  }
  if (typeof assignmentId === 'number' && Number.isSafeInteger(assignmentId) && assignmentId > 0) {
    return String(assignmentId);
  }
  return null;
}

/** Stable cache keys for training-session history. */
export const trainingSessionKeys = {
  all: ['training-sessions'] as const,
  /** Cache key for one assignment's session history. */
  history: (assignmentId: string) => ['training-sessions', 'history', assignmentId] as const,
};

/** Loads the session history for one assignment. */
export function useTrainingSessionHistory(
  assignmentId: AssignmentId,
): UseQueryResult<TrainingSession[], Error> {
  const normalizedAssignmentId = normalizeAssignmentId(assignmentId);

  return useQuery({
    queryKey: trainingSessionKeys.history(normalizedAssignmentId ?? ''),
    enabled: normalizedAssignmentId !== null,
    queryFn: () => {
      if (normalizedAssignmentId === null) {
        throw new Error('Se requiere un identificador válido de asignación.');
      }
      return getTrainingSessionApi().listForAssignment(normalizedAssignmentId);
    },
  });
}

/** Registers a session and refreshes that assignment's history. */
export function useRegisterTrainingSession(
  assignmentId: AssignmentId,
): UseMutationResult<TrainingSession, Error, TrainingSessionInput> {
  const queryClient = useQueryClient();
  const normalizedAssignmentId = normalizeAssignmentId(assignmentId);

  return useMutation({
    mutationFn: (input) => {
      if (normalizedAssignmentId === null) {
        throw new Error('Se requiere un identificador válido de asignación.');
      }
      return getTrainingSessionApi().register(normalizedAssignmentId, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reports', 'data', 'rep-04'] });
      if (normalizedAssignmentId !== null) {
        void queryClient.invalidateQueries({
          queryKey: trainingSessionKeys.history(normalizedAssignmentId),
        });
      }
    },
  });
}
