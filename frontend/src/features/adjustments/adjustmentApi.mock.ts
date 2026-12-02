import { ApiError } from '../../shared/api/apiError';
import {
  ADJUSTMENT_ERROR_CODES as ERRORS,
  isOpenAdjustmentStatus,
  type AdjustmentApi,
  type AdjustmentOption,
  type AdjustmentRequest,
  type AdjustmentRequestInput,
  type AdjustmentRequestOptions,
  type AdjustmentResolutionInput,
} from './types';

// Trainer and client ids must match the demo users of
// `shared/auth/authApi.mock.ts` (`user-<email>`); otherwise the demo client
// would see no requests and the demo trainers could resolve nothing.
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';
const DEMO_TRAINER_ID = 'user-trainer@forjafit.demo';
const DEMO_CHIEF_ID = 'user-chief@forjafit.demo';

/** Trainers a client can choose from. */
const TRAINERS: readonly AdjustmentOption[] = [
  { id: DEMO_TRAINER_ID, name: 'Marcos García' },
  { id: DEMO_CHIEF_ID, name: 'Ana Lorente' },
];

/** Demo clients, used to show the requester's name. */
const CLIENTS: readonly AdjustmentOption[] = [
  { id: DEMO_CLIENT_ID, name: 'Rodrigo Ramos' },
  { id: 'client-2', name: 'Carlos Mendieta' },
  { id: 'client-3', name: 'Elena Valdés' },
];

/** Every demo routine: assigned ones and the ones produced by adjustments. */
const ROUTINES: readonly AdjustmentOption[] = [
  { id: 'routine-1', name: 'Hipertrofia tren superior' },
  { id: 'routine-2', name: 'Fuerza máxima · fase 2' },
  { id: 'routine-3', name: 'Movilidad y control articular' },
  { id: 'routine-4', name: 'Fuerza máxima · fase 2 (ajustada)' },
  { id: 'routine-5', name: 'Movilidad y control articular · fase 2' },
  { id: 'routine-6', name: 'Resistencia general' },
  { id: 'routine-7', name: 'Hipertrofia tren inferior' },
];

/** Routines assigned to each client (the `assignment` relation). */
const ASSIGNMENTS: Readonly<Record<string, readonly string[]>> = {
  [DEMO_CLIENT_ID]: ['routine-1', 'routine-2', 'routine-3'],
  'client-2': ['routine-6'],
  'client-3': ['routine-7'],
};

/** Initial requests: one per status the demo needs to show. */
const INITIAL_REQUESTS: readonly AdjustmentRequest[] = [
  {
    id: 'adjustment-1',
    clientId: DEMO_CLIENT_ID,
    clientName: 'Rodrigo Ramos',
    routineId: 'routine-1',
    routineName: 'Hipertrofia tren superior',
    trainerId: DEMO_TRAINER_ID,
    trainerName: 'Marcos García',
    reason: 'Siento dolor en el hombro izquierdo al hacer fondos y press inclinado.',
    requestDate: '2026-11-28',
    status: 'PENDING',
  },
  {
    id: 'adjustment-2',
    clientId: DEMO_CLIENT_ID,
    clientName: 'Rodrigo Ramos',
    routineId: 'routine-2',
    routineName: 'Fuerza máxima · fase 2',
    trainerId: DEMO_TRAINER_ID,
    trainerName: 'Marcos García',
    reason: 'Sobrecarga en la espalda baja durante el peso muerto.',
    requestDate: '2026-11-10',
    status: 'RESOLVED',
    result: {
      description: 'Se sustituye el peso muerto por peso muerto con barra hexagonal 4x6.',
      responseDate: '2026-11-12',
      resolverTrainerId: DEMO_TRAINER_ID,
      resolverTrainerName: 'Marcos García',
      resultingRoutineId: 'routine-4',
      resultingRoutineName: 'Fuerza máxima · fase 2 (ajustada)',
    },
  },
  {
    id: 'adjustment-3',
    clientId: DEMO_CLIENT_ID,
    clientName: 'Rodrigo Ramos',
    routineId: 'routine-3',
    routineName: 'Movilidad y control articular',
    trainerId: DEMO_CHIEF_ID,
    trainerName: 'Ana Lorente',
    reason: 'Gané rango de movimiento en los tobillos y quiero pasar a la fase 2.',
    requestDate: '2026-10-02',
    status: 'RESOLVED',
    result: {
      description: 'Se avanza a la fase 2 con movilidad dinámica de cadera y dorsiflexión.',
      responseDate: '2026-10-04',
      resolverTrainerId: DEMO_CHIEF_ID,
      resolverTrainerName: 'Ana Lorente',
      resultingRoutineId: 'routine-5',
      resultingRoutineName: 'Movilidad y control articular · fase 2',
    },
  },
  {
    id: 'adjustment-4',
    clientId: 'client-2',
    clientName: 'Carlos Mendieta',
    routineId: 'routine-6',
    routineName: 'Resistencia general',
    trainerId: DEMO_TRAINER_ID,
    trainerName: 'Marcos García',
    reason: 'No puedo completar el circuito final por falta de tiempo.',
    requestDate: '2026-11-25',
    status: 'PENDING',
  },
  {
    id: 'adjustment-5',
    clientId: 'client-3',
    clientName: 'Elena Valdés',
    routineId: 'routine-7',
    routineName: 'Hipertrofia tren inferior',
    trainerId: DEMO_CHIEF_ID,
    trainerName: 'Ana Lorente',
    reason: 'Molestia en la rodilla derecha con las sentadillas profundas.',
    requestDate: '2026-11-20',
    status: 'IN_PROGRESS',
  },
];

/** In-memory `request` + `adjustment_result` rows. */
let records: AdjustmentRequest[] = structuredClone([...INITIAL_REQUESTS]);

/** Returns a copied value asynchronously to mimic a network request. */
function resolve<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

/** Today's date as `YYYY-MM-DD`. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Finds an option by id, or `undefined`. */
function findOption(
  options: readonly AdjustmentOption[],
  id: string,
): AdjustmentOption | undefined {
  return options.find((option) => option.id === id);
}

/** Rejects empty or whitespace-only text, as the backend entities do. */
function ensureText(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new ApiError(422, 'The text field must not be empty.', ERRORS.invalidInput);
  }
  return trimmed;
}

/** Finds a request or rejects with 404. */
function findRequest(requestId: string): AdjustmentRequest {
  const request = records.find((record) => record.id === requestId);
  if (request === undefined) {
    throw new ApiError(404, 'The adjustment request does not exist.', ERRORS.requestNotFound);
  }
  return request;
}

/** Routines a request can be resolved with: any routine except the one being adjusted. */
function resultingRoutinesFor(request: AdjustmentRequest): AdjustmentOption[] {
  return ROUTINES.filter((routine) => routine.id !== request.routineId);
}

/**
 * In-memory adjustment API used for the static demo and the tests.
 *
 * @remarks
 * It enforces the same rules the backend will (E8-07): the routine must be
 * assigned to the client, only one open request per client and routine (R12),
 * and only the selected trainer can resolve a request (RF-34).
 */
export const adjustmentApiMock: AdjustmentApi = {
  /** Returns the client's requests, newest first. */
  listForClient(clientId: string): Promise<AdjustmentRequest[]> {
    return resolve(
      records
        .filter((record) => record.clientId === clientId)
        .sort((a, b) => b.requestDate.localeCompare(a.requestDate)),
    );
  },

  /** Returns only the requests addressed to the trainer, newest first. */
  listForTrainer(trainerId: string): Promise<AdjustmentRequest[]> {
    return resolve(
      records
        .filter((record) => record.trainerId === trainerId)
        .sort((a, b) => b.requestDate.localeCompare(a.requestDate)),
    );
  },

  /** Returns the client's assigned routines and the selectable trainers. */
  getRequestOptions(clientId: string): Promise<AdjustmentRequestOptions> {
    const assigned = ASSIGNMENTS[clientId] ?? [];
    return resolve({
      routines: ROUTINES.filter((routine) => assigned.includes(routine.id)),
      trainers: [...TRAINERS],
    });
  },

  /** Returns the routines the request can be resolved with. */
  async getResultingRoutineOptions(requestId: string): Promise<AdjustmentOption[]> {
    return resolve(resultingRoutinesFor(findRequest(requestId)));
  },

  /** Creates a pending request after checking assignment, trainer and R12. */
  async create(clientId: string, input: AdjustmentRequestInput): Promise<AdjustmentRequest> {
    const reason = ensureText(input.reason);

    const routine = findOption(ROUTINES, input.routineId);
    if (routine === undefined || !(ASSIGNMENTS[clientId] ?? []).includes(routine.id)) {
      throw new ApiError(
        422,
        'The routine is not assigned to the client.',
        ERRORS.routineNotAssigned,
      );
    }

    const trainer = findOption(TRAINERS, input.trainerId);
    if (trainer === undefined) {
      throw new ApiError(422, 'The selected trainer does not exist.', ERRORS.trainerNotFound);
    }

    // R12: only one open request per client and routine.
    const hasOpenRequest = records.some(
      (record) =>
        record.clientId === clientId &&
        record.routineId === routine.id &&
        isOpenAdjustmentStatus(record.status),
    );
    if (hasOpenRequest) {
      throw new ApiError(
        409,
        'The routine already has a pending adjustment request.',
        ERRORS.pendingRequestExists,
      );
    }

    const record: AdjustmentRequest = {
      id: `adjustment-${Date.now()}`,
      clientId,
      clientName: findOption(CLIENTS, clientId)?.name ?? clientId,
      routineId: routine.id,
      routineName: routine.name,
      trainerId: trainer.id,
      trainerName: trainer.name,
      reason,
      requestDate: today(),
      status: 'PENDING',
    };
    records = [...records, record];
    return resolve(record);
  },

  /** Records the result after checking trainer, status and resulting routine. */
  async resolve(
    requestId: string,
    trainerId: string,
    input: AdjustmentResolutionInput,
  ): Promise<AdjustmentRequest> {
    const request = findRequest(requestId);

    // RF-34: only the trainer the client selected can resolve it.
    if (request.trainerId !== trainerId) {
      throw new ApiError(
        403,
        'Only the selected trainer can resolve this request.',
        ERRORS.trainerMismatch,
      );
    }
    if (!isOpenAdjustmentStatus(request.status)) {
      throw new ApiError(409, 'The request is no longer open.', ERRORS.requestNotOpen);
    }

    const description = ensureText(input.description);
    const resultingRoutine = findOption(resultingRoutinesFor(request), input.resultingRoutineId);
    if (resultingRoutine === undefined) {
      throw new ApiError(
        422,
        'The resulting routine must exist and differ from the adjusted one.',
        ERRORS.invalidResultingRoutine,
      );
    }

    const resolved: AdjustmentRequest = {
      ...request,
      status: 'RESOLVED',
      result: {
        description,
        responseDate: today(),
        resolverTrainerId: trainerId,
        resolverTrainerName: request.trainerName,
        resultingRoutineId: resultingRoutine.id,
        resultingRoutineName: resultingRoutine.name,
      },
    };
    records = records.map((record) => (record.id === requestId ? resolved : record));
    return resolve(resolved);
  },
};

/**
 * Restores the initial demo requests.
 *
 * @remarks
 * The store lives at module level, so tests call this in `beforeEach` to keep
 * one test's changes from leaking into the next.
 */
export function resetAdjustmentApiMock(): void {
  records = structuredClone([...INITIAL_REQUESTS]);
}
