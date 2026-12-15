import { ApiError } from '../../../shared/api/apiError';
import {
  ADJUSTMENT_ERROR_CODES as ERRORS,
  isOpenAdjustmentStatus,
  type AdjustmentApi,
  type AdjustmentOption,
  type AdjustmentRequest,
  type AdjustmentRequestInput,
  type AdjustmentRequestOptions,
  type AdjustmentResolutionInput,
  type CompositionEntry,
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

/** `assignment` row: an open assignment has no `endDate`. */
/** Program of each demo routine; adjusted routines keep the original's program. */
const ROUTINE_PROGRAMS: Record<string, { programId: number; programName: string }> = {
  'routine-1': { programId: 1, programName: 'Hipertrofia' },
  'routine-2': { programId: 2, programName: 'Fuerza' },
  'routine-3': { programId: 3, programName: 'Movilidad y rehabilitación' },
  'routine-4': { programId: 2, programName: 'Fuerza' },
  'routine-5': { programId: 3, programName: 'Movilidad y rehabilitación' },
  'routine-6': { programId: 4, programName: 'Acondicionamiento general' },
  'routine-7': { programId: 1, programName: 'Hipertrofia' },
};

/** Program fields of a request for a routine, or none when the routine has no known program. */
function programOf(routineId: string): Pick<AdjustmentRequest, 'programId' | 'programName'> {
  return ROUTINE_PROGRAMS[routineId] ?? {};
}

interface MockAssignment {
  clientId: string;
  routineId: string;
  assignmentDate: string;
  endDate?: string;
}

/** Everything the mock stores; rebuilt from scratch by `resetAdjustmentApiMock`. */
interface MockState {
  routines: AdjustmentOption[];
  /** `contains` rows per routine, in execution order. */
  compositions: Record<string, CompositionEntry[]>;
  assignments: MockAssignment[];
  /** `request` rows plus their `adjustment_result`. */
  requests: AdjustmentRequest[];
}

/** Builds one composition entry. */
function entry(
  exerciseId: string,
  exerciseName: string,
  sets: number,
  repetitions: number,
  restSeconds: number,
): CompositionEntry {
  return { exerciseId, exerciseName, sets, repetitions, restSeconds };
}

/**
 * Initial demo data.
 *
 * @remarks
 * The two resolved requests already went through the full flow: their
 * resulting routines (`routine-4`, `routine-5`) are assigned to Rodrigo and
 * the assignments of the original routines are closed.
 */
function createInitialState(): MockState {
  return {
    routines: [
      { id: 'routine-1', name: 'Hipertrofia tren superior' },
      { id: 'routine-2', name: 'Fuerza máxima · fase 2' },
      { id: 'routine-3', name: 'Movilidad y control articular' },
      { id: 'routine-4', name: 'Fuerza máxima · fase 2 (ajustada)' },
      { id: 'routine-5', name: 'Movilidad y control articular (ajustada)' },
      { id: 'routine-6', name: 'Resistencia general' },
      { id: 'routine-7', name: 'Hipertrofia tren inferior' },
    ],
    compositions: {
      'routine-1': [
        entry('exercise-1', 'Press de banca', 4, 10, 90),
        entry('exercise-2', 'Fondos en paralelas', 3, 12, 60),
        entry('exercise-3', 'Press inclinado con mancuernas', 3, 10, 90),
        entry('exercise-4', 'Remo con barra', 4, 10, 90),
      ],
      'routine-2': [
        entry('exercise-5', 'Sentadilla', 5, 5, 180),
        entry('exercise-6', 'Peso muerto', 5, 5, 180),
        entry('exercise-7', 'Press militar', 4, 6, 120),
      ],
      'routine-3': [
        entry('exercise-8', 'Movilidad de tobillo', 3, 15, 30),
        entry('exercise-9', 'Puente de glúteos', 3, 12, 45),
        entry('exercise-10', 'Estiramiento de isquiotibiales', 3, 10, 30),
      ],
      'routine-4': [
        entry('exercise-5', 'Sentadilla', 5, 5, 180),
        entry('exercise-7', 'Press militar', 3, 6, 120),
      ],
      'routine-5': [
        entry('exercise-8', 'Movilidad de tobillo', 4, 20, 20),
        entry('exercise-9', 'Puente de glúteos', 3, 15, 30),
        entry('exercise-10', 'Estiramiento de isquiotibiales', 3, 10, 30),
      ],
      'routine-6': [
        entry('exercise-11', 'Burpees', 4, 12, 60),
        entry('exercise-12', 'Saltos a la comba', 4, 50, 45),
        entry('exercise-4', 'Remo con barra', 3, 12, 60),
      ],
      'routine-7': [
        entry('exercise-13', 'Sentadilla profunda', 4, 10, 90),
        entry('exercise-14', 'Prensa de piernas', 4, 12, 90),
        entry('exercise-15', 'Zancadas', 3, 12, 60),
      ],
    },
    assignments: [
      { clientId: DEMO_CLIENT_ID, routineId: 'routine-1', assignmentDate: '2026-09-01' },
      {
        clientId: DEMO_CLIENT_ID,
        routineId: 'routine-2',
        assignmentDate: '2026-09-01',
        endDate: '2026-11-12',
      },
      { clientId: DEMO_CLIENT_ID, routineId: 'routine-4', assignmentDate: '2026-11-12' },
      {
        clientId: DEMO_CLIENT_ID,
        routineId: 'routine-3',
        assignmentDate: '2026-08-01',
        endDate: '2026-10-04',
      },
      { clientId: DEMO_CLIENT_ID, routineId: 'routine-5', assignmentDate: '2026-10-04' },
      { clientId: 'client-2', routineId: 'routine-6', assignmentDate: '2026-10-15' },
      { clientId: 'client-3', routineId: 'routine-7', assignmentDate: '2026-10-20' },
    ],
    requests: [
      {
        id: 'adjustment-1',
        clientId: DEMO_CLIENT_ID,
        clientName: 'Rodrigo Ramos',
        routineId: 'routine-1',
        routineName: 'Hipertrofia tren superior',
        ...programOf('routine-1'),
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
        ...programOf('routine-2'),
        trainerId: DEMO_TRAINER_ID,
        trainerName: 'Marcos García',
        reason: 'Sobrecarga en la espalda baja durante el peso muerto.',
        requestDate: '2026-11-10',
        status: 'RESOLVED',
        result: {
          description: 'Se quita el peso muerto y el press militar baja a 3 series.',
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
        ...programOf('routine-3'),
        trainerId: DEMO_CHIEF_ID,
        trainerName: 'Ana Lorente',
        reason: 'Gané rango de movimiento en los tobillos y quiero más volumen.',
        requestDate: '2026-10-02',
        status: 'RESOLVED',
        result: {
          description: 'Más repeticiones de movilidad de tobillo y descansos más cortos.',
          responseDate: '2026-10-04',
          resolverTrainerId: DEMO_CHIEF_ID,
          resolverTrainerName: 'Ana Lorente',
          resultingRoutineId: 'routine-5',
          resultingRoutineName: 'Movilidad y control articular (ajustada)',
        },
      },
      {
        id: 'adjustment-4',
        clientId: 'client-2',
        clientName: 'Carlos Mendieta',
        routineId: 'routine-6',
        routineName: 'Resistencia general',
        ...programOf('routine-6'),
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
        ...programOf('routine-7'),
        trainerId: DEMO_CHIEF_ID,
        trainerName: 'Ana Lorente',
        reason: 'Molestia en la rodilla derecha con las sentadillas profundas.',
        requestDate: '2026-11-20',
        status: 'IN_PROGRESS',
      },
    ],
  };
}

let state: MockState = createInitialState();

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
  const request = state.requests.find((record) => record.id === requestId);
  if (request === undefined) {
    throw new ApiError(404, 'The adjustment request does not exist.', ERRORS.requestNotFound);
  }
  return request;
}

/** Ids of the routines a client has an open assignment for. */
function activeRoutineIds(clientId: string): string[] {
  return state.assignments
    .filter((assignment) => assignment.clientId === clientId && assignment.endDate === undefined)
    .map((assignment) => assignment.routineId);
}

/** Returns whether a value is an integer greater than or equal to `min`. */
function isIntegerFrom(value: number, min: number): boolean {
  return Number.isInteger(value) && value >= min;
}

/**
 * Checks the adjusted composition against the original one.
 *
 * @remarks
 * An adjustment can remove, reorder or change exercises, never add new ones.
 * Values follow the `contains` checks: sets and repetitions > 0, rest >= 0.
 * Names are taken from the original, not from the client of the API.
 */
function validateComposition(
  original: readonly CompositionEntry[],
  adjusted: readonly CompositionEntry[],
): CompositionEntry[] {
  const seen = new Set<string>();
  const result = adjusted.map((item) => {
    const source = original.find((candidate) => candidate.exerciseId === item.exerciseId);
    const isValid =
      source !== undefined &&
      !seen.has(item.exerciseId) &&
      isIntegerFrom(item.sets, 1) &&
      isIntegerFrom(item.repetitions, 1) &&
      isIntegerFrom(item.restSeconds, 0);
    if (!isValid) {
      throw new ApiError(422, 'The adjusted composition is not valid.', ERRORS.invalidComposition);
    }
    seen.add(item.exerciseId);
    return { ...item, exerciseName: source.exerciseName };
  });

  if (result.length === 0) {
    throw new ApiError(
      422,
      'The adjusted routine needs at least one exercise.',
      ERRORS.invalidComposition,
    );
  }
  return result;
}

/**
 * In-memory adjustment API used for the static demo and the tests.
 *
 * @remarks
 * It enforces the same rules the backend will (E8-07): the routine must be
 * assigned to the client, only one open request per client and routine (R12),
 * and only the selected trainer can resolve a request (RF-34). Resolving
 * mimics the backend transaction: it creates the adjusted routine, closes the
 * old assignment and assigns the new routine to the client.
 */
export const adjustmentApiMock: AdjustmentApi = {
  /** Returns the client's requests, newest first. */
  listForClient(clientId: string): Promise<AdjustmentRequest[]> {
    return resolve(
      state.requests
        .filter((record) => record.clientId === clientId)
        .sort((a, b) => b.requestDate.localeCompare(a.requestDate)),
    );
  },

  /** Returns only the requests addressed to the trainer, newest first. */
  listForTrainer(trainerId: string): Promise<AdjustmentRequest[]> {
    return resolve(
      state.requests
        .filter((record) => record.trainerId === trainerId)
        .sort((a, b) => b.requestDate.localeCompare(a.requestDate)),
    );
  },

  /** Returns the client's currently assigned routines and the selectable trainers. */
  getRequestOptions(clientId: string): Promise<AdjustmentRequestOptions> {
    const active = activeRoutineIds(clientId);
    return resolve({
      routines: state.routines.filter((routine) => active.includes(routine.id)),
      trainers: [...TRAINERS],
    });
  },

  /** Returns the composition of the routine the request wants adjusted. */
  async getOriginalComposition(requestId: string): Promise<CompositionEntry[]> {
    const request = findRequest(requestId);
    return resolve(state.compositions[request.routineId] ?? []);
  },

  /** Creates a pending request after checking assignment, trainer and R12. */
  async create(clientId: string, input: AdjustmentRequestInput): Promise<AdjustmentRequest> {
    const reason = ensureText(input.reason);

    const routine = findOption(state.routines, input.routineId);
    if (routine === undefined || !activeRoutineIds(clientId).includes(routine.id)) {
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
    const hasOpenRequest = state.requests.some(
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
      ...programOf(routine.id),
      trainerId: trainer.id,
      trainerName: trainer.name,
      reason,
      requestDate: today(),
      status: 'PENDING',
    };
    state.requests = [...state.requests, record];
    return resolve(record);
  },

  /** Creates the adjusted routine, reassigns it and records the result. */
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
    const composition = validateComposition(
      state.compositions[request.routineId] ?? [],
      input.composition,
    );

    // New routine built from the original (its origin, RF-27) with the adjusted composition.
    const date = today();
    const newRoutine: AdjustmentOption = {
      id: `routine-${Date.now()}`,
      name: `${request.routineName} (ajustada)`,
    };
    state.routines = [...state.routines, newRoutine];
    state.compositions = { ...state.compositions, [newRoutine.id]: composition };

    // Close the old assignment (kept for sessions and reports) and assign the new routine.
    state.assignments = [
      ...state.assignments.map((assignment) =>
        assignment.clientId === request.clientId &&
        assignment.routineId === request.routineId &&
        assignment.endDate === undefined
          ? { ...assignment, endDate: date }
          : assignment,
      ),
      { clientId: request.clientId, routineId: newRoutine.id, assignmentDate: date },
    ];

    const resolved: AdjustmentRequest = {
      ...request,
      status: 'RESOLVED',
      result: {
        description,
        responseDate: date,
        resolverTrainerId: trainerId,
        resolverTrainerName: request.trainerName,
        resultingRoutineId: newRoutine.id,
        resultingRoutineName: newRoutine.name,
      },
    };
    state.requests = state.requests.map((record) => (record.id === requestId ? resolved : record));
    return resolve(resolved);
  },
};

/**
 * Restores the initial demo data.
 *
 * @remarks
 * The store lives at module level, so tests call this in `beforeEach` to keep
 * one test's changes from leaking into the next.
 */
export function resetAdjustmentApiMock(): void {
  state = createInitialState();
}
