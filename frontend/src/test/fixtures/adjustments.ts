import type { AdjustmentRequest } from '../../features/adjustments/api/types';

/**
 * Builds an adjustment request for component tests.
 *
 * @remarks
 * Components receive requests through props, so their tests build them here
 * instead of going through the mock API. Override only what a test cares about.
 *
 * @param overrides - Fields to change from the pending default.
 * @returns A complete request.
 */
export function buildAdjustmentRequest(
  overrides: Partial<AdjustmentRequest> = {},
): AdjustmentRequest {
  return {
    id: 'adjustment-1',
    clientId: 'client-1',
    clientName: 'Rodrigo Ramos',
    routineId: 'routine-1',
    routineName: 'Hipertrofia tren superior',
    trainerId: 'trainer-1',
    trainerName: 'Marcos García',
    reason: 'Dolor en el hombro al hacer fondos.',
    requestDate: '2026-11-28',
    status: 'PENDING',
    ...overrides,
  };
}

/**
 * Builds a resolved request with its result.
 *
 * @returns A resolved request whose result names an adjusted routine.
 */
export function buildResolvedRequest(): AdjustmentRequest {
  return buildAdjustmentRequest({
    id: 'adjustment-2',
    status: 'RESOLVED',
    result: {
      description: 'Se quitan los fondos.',
      responseDate: '2026-11-30',
      resolverTrainerId: 'trainer-1',
      resolverTrainerName: 'Marcos García',
      resultingRoutineId: 'routine-9',
      resultingRoutineName: 'Hipertrofia tren superior (ajustada)',
    },
  });
}
