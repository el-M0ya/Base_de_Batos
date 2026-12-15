import { ApiError } from '../../../shared/api/apiError';
import type { StaffRole } from '../../../shared/types/roles';
import type { PersonOption } from '../../../shared/types/users';
import { isIsoDate, todayIsoDate } from '../../../shared/utils/isoDate';
import {
  ROUTINE_ASSIGNMENT_ERROR_CODES as ERRORS,
  type AssignableRoutine,
  type AssignmentInput,
  type AssignmentOptions,
  type ClientAssignment,
  type ProgramOption,
  type RoutineAssignmentApi,
} from './types';

// Ids match the demo users of `shared/auth/authApi.mock.ts` (`user-<email>`)
// and the program-access mock (clients, programs, enrollments), so the
// enrollment and assignment screens tell the same story.
const DEMO_TRAINER_ID = 'user-trainer@forjafit.demo';
const DEMO_CHIEF_ID = 'user-chief@forjafit.demo';
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';

/**
 * Programs a signed-in trainer works with in the demo.
 *
 * @remarks
 * The mock does not know which trainer is signed in, so every trainer gets
 * the demo trainer's authorizations of the program-access mock (program-1
 * and program-2). The server scopes by the real trainer (#204).
 */
const DEMO_TRAINER_PROGRAM_IDS: readonly string[] = ['program-1', 'program-2'];

/** Client account; inactive ones keep their records but are not offered. */
interface MockClient extends PersonOption {
  active: boolean;
}

/** Stored routine: the picker's data without the joined names. */
type MockRoutine = Omit<AssignableRoutine, 'programName' | 'creatorName'> & {
  creatorId: string;
};

/** `inscribed` row. */
interface MockEnrollment {
  clientId: string;
  programId: string;
}

/** `assignment` row, ended ones included. */
interface MockAssignment extends ClientAssignment {
  clientId: string;
}

/** Everything the mock stores; rebuilt from scratch by `resetRoutineAssignmentApiMock`. */
interface MockState {
  clients: MockClient[];
  trainers: PersonOption[];
  programs: ProgramOption[];
  routines: MockRoutine[];
  enrollments: MockEnrollment[];
  assignments: MockAssignment[];
  /** Next assignment id, like the table's serial column. */
  nextAssignmentId: number;
}

/**
 * Initial demo data.
 *
 * @remarks
 * Routines cover every status. Rodrigo Ramos has two active assignments and an
 * ended one (routine 998: hidden from the list, yet assigning it again is a
 * duplicate); Carlos Mendieta has one; Elena Valdés has no enrollments and no
 * assignments, so every state of the screen can be shown.
 */
function createInitialState(): MockState {
  return {
    clients: [
      { id: DEMO_CLIENT_ID, name: 'Rodrigo Ramos', email: 'client@forjafit.demo', active: true },
      { id: 'client-2', name: 'Carlos Mendieta', email: 'carlos@forjafit.demo', active: true },
      { id: 'client-3', name: 'Elena Valdés', email: 'elena@forjafit.demo', active: true },
      { id: 'client-4', name: 'Sofía Herrera', email: 'inactive@forjafit.demo', active: false },
    ],
    trainers: [
      { id: DEMO_TRAINER_ID, name: 'Marcos García', email: 'trainer@forjafit.demo' },
      { id: DEMO_CHIEF_ID, name: 'Ana Lorente', email: 'chief@forjafit.demo' },
    ],
    programs: [
      { id: 'program-1', name: 'Fuerza de tren superior' },
      { id: 'program-2', name: 'Hipertrofia general' },
      { id: 'program-3', name: 'Movilidad y recuperación' },
      { id: 'program-4', name: 'Resistencia cardiovascular' },
    ],
    routines: [
      {
        id: '1001',
        name: 'Fuerza tren superior',
        programId: 'program-1',
        creatorId: DEMO_TRAINER_ID,
        creationDate: '2026-11-25',
        status: 'APPROVED',
        totalExercises: 8,
        intensity: 'MEDIUM',
        distribution: { strength: 50, cardio: 30, flexibility: 20 },
      },
      {
        id: '1004',
        name: 'Movilidad suave',
        programId: 'program-3',
        creatorId: DEMO_CHIEF_ID,
        creationDate: '2026-11-20',
        status: 'PENDING_REVIEW',
        totalExercises: 6,
        intensity: 'LOW',
        distribution: { strength: 20, cardio: 15, flexibility: 65 },
      },
      {
        id: '998',
        name: 'Fuerza máxima · fase 1',
        programId: 'program-1',
        creatorId: DEMO_TRAINER_ID,
        creationDate: '2026-11-05',
        status: 'REJECTED',
        totalExercises: 8,
        intensity: 'HIGH',
        distribution: { strength: 60, cardio: 30, flexibility: 10 },
      },
      {
        id: '1007',
        name: 'Fuerza tren superior · fase 2',
        programId: 'program-1',
        creatorId: DEMO_CHIEF_ID,
        creationDate: '2026-11-29',
        status: 'APPROVED',
        totalExercises: 8,
        intensity: 'MEDIUM',
        distribution: { strength: 50, cardio: 30, flexibility: 20 },
      },
      {
        id: '1009',
        name: 'Hipertrofia de pierna',
        programId: 'program-2',
        creatorId: DEMO_TRAINER_ID,
        creationDate: '2026-11-18',
        status: 'APPROVED',
        totalExercises: 10,
        intensity: 'HIGH',
        distribution: { strength: 75, cardio: 15, flexibility: 10 },
      },
      {
        id: '1002',
        name: 'Hipertrofia general · bloque A',
        programId: 'program-2',
        creatorId: DEMO_CHIEF_ID,
        creationDate: '2026-11-12',
        status: 'REPLACED',
        totalExercises: 10,
        intensity: 'HIGH',
        distribution: { strength: 70, cardio: 20, flexibility: 10 },
      },
      {
        id: '1010',
        name: 'Recuperación activa',
        programId: 'program-3',
        creatorId: DEMO_TRAINER_ID,
        creationDate: '2026-12-01',
        status: 'PENDING_REVIEW',
        totalExercises: 6,
        intensity: 'LOW',
        distribution: { strength: 20, cardio: 15, flexibility: 65 },
      },
      {
        id: '1012',
        name: 'Resistencia aeróbica',
        programId: 'program-4',
        creatorId: DEMO_CHIEF_ID,
        creationDate: '2026-12-02',
        status: 'APPROVED',
        totalExercises: 9,
        intensity: 'MEDIUM',
        distribution: { strength: 30, cardio: 60, flexibility: 10 },
      },
    ],
    enrollments: [
      { clientId: DEMO_CLIENT_ID, programId: 'program-1' },
      { clientId: DEMO_CLIENT_ID, programId: 'program-3' },
      { clientId: 'client-2', programId: 'program-2' },
    ],
    assignments: [
      {
        id: '1',
        clientId: DEMO_CLIENT_ID,
        routineId: '1001',
        startDate: '2026-11-25',
        endDate: null,
      },
      {
        id: '2',
        clientId: DEMO_CLIENT_ID,
        routineId: '1004',
        startDate: '2026-11-25',
        endDate: '2027-12-31',
      },
      {
        id: '3',
        clientId: DEMO_CLIENT_ID,
        routineId: '998',
        startDate: '2026-11-10',
        endDate: '2026-11-30',
      },
      {
        id: '4',
        clientId: 'client-2',
        routineId: '1009',
        startDate: '2026-11-20',
        endDate: '2027-12-31',
      },
    ],
    nextAssignmentId: 5,
  };
}

let state: MockState = createInitialState();

/** Returns a copied value asynchronously to mimic a network request. */
function resolve<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

/** Sorts by display name, following Spanish alphabetical order. */
function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'es');
}

/** Finds a client, trainer, program or routine by id. */
function findById<T extends { id: string }>(items: readonly T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

/** Rejects an unknown client with the backend's 404. */
function ensureClientExists(clientId: string): void {
  if (!findById(state.clients, clientId)) {
    throw new ApiError(404, 'The client does not exist.', ERRORS.notFound, {
      resource: 'client',
      identifier: clientId,
    });
  }
}

/** Whether an assignment is active today: started and not ended (backend `is_active`). */
function isActive(row: MockAssignment, today: string): boolean {
  return row.startDate <= today && (row.endDate === null || today <= row.endDate);
}

/** Whether the role sees records of a program: administrators see them all. */
function canSeeProgram(role: StaffRole, programId: string): boolean {
  return role === 'administrator' || DEMO_TRAINER_PROGRAM_IDS.includes(programId);
}

/** Whether the role sees a routine, by the routine's program. */
function canSeeRoutine(role: StaffRole, routineId: string): boolean {
  const routine = findById(state.routines, routineId);
  return routine !== undefined && canSeeProgram(role, routine.programId);
}

/** Adds the program and creator names to a stored routine. */
function withNames({ creatorId, ...routine }: MockRoutine): AssignableRoutine {
  return {
    ...routine,
    programName: findById(state.programs, routine.programId)?.name ?? `#${routine.programId}`,
    creatorName: findById(state.trainers, creatorId)?.name ?? `#${creatorId}`,
  };
}

/** Public fields of an assignment row. */
function toClientAssignment({
  id,
  routineId,
  startDate,
  endDate,
}: MockAssignment): ClientAssignment {
  return { id, routineId, startDate, endDate };
}

/**
 * In-memory routine assignment API used for the static demo and the tests.
 *
 * @remarks
 * `createAssignment` runs the backend's checks in the same order and answers
 * with the same statuses, codes and `details`, so error handling can be
 * tested without the server. Queries apply the trainer scope proposed in
 * backend issue #204 (see {@link DEMO_TRAINER_PROGRAM_IDS}).
 */
export const routineAssignmentApiMock: RoutineAssignmentApi = {
  /** Returns active clients and the role's programs, sorted by name. */
  getOptions(role: StaffRole): Promise<AssignmentOptions> {
    return resolve({
      clients: state.clients
        .filter((client) => client.active)
        .map(({ id, name, email }) => ({ id, name, email }))
        .sort(byName),
      programs: state.programs.filter((program) => canSeeProgram(role, program.id)).sort(byName),
    });
  },

  /** Returns the role's routines with names, newest first. */
  listRoutines(role: StaffRole): Promise<AssignableRoutine[]> {
    return resolve(
      state.routines
        .filter((routine) => canSeeProgram(role, routine.programId))
        .map(withNames)
        .sort(
          (a, b) =>
            b.creationDate.localeCompare(a.creationDate) ||
            b.id.localeCompare(a.id, undefined, { numeric: true }),
        ),
    );
  },

  /** Returns the client's enrolled programs the role sees, sorted by name. */
  async listClientPrograms(role: StaffRole, clientId: string): Promise<ProgramOption[]> {
    ensureClientExists(clientId);
    return resolve(
      state.programs
        .filter(
          (program) =>
            canSeeProgram(role, program.id) &&
            state.enrollments.some(
              (row) => row.clientId === clientId && row.programId === program.id,
            ),
        )
        .sort(byName),
    );
  },

  /** Returns the client's active assignments the role sees, newest first (backend order). */
  async listClientAssignments(role: StaffRole, clientId: string): Promise<ClientAssignment[]> {
    ensureClientExists(clientId);
    const today = todayIsoDate();
    return resolve(
      state.assignments
        .filter(
          (row) =>
            row.clientId === clientId && isActive(row, today) && canSeeRoutine(role, row.routineId),
        )
        .sort(
          (a, b) =>
            b.startDate.localeCompare(a.startDate) ||
            b.id.localeCompare(a.id, undefined, { numeric: true }),
        )
        .map(toClientAssignment),
    );
  },

  /** Assigns a routine after the backend's checks, in the same order. */
  async createAssignment(input: AssignmentInput): Promise<void> {
    if (!isIsoDate(input.startDate) || (input.endDate !== null && !isIsoDate(input.endDate))) {
      throw new ApiError(422, 'The dates must be valid calendar dates.', ERRORS.validation);
    }
    if (input.endDate !== null && input.endDate < input.startDate) {
      throw new ApiError(
        422,
        'The end date cannot precede the assignment date.',
        ERRORS.invalidInput,
      );
    }
    const routine = findById(state.routines, input.routineId);
    if (!routine) {
      throw new ApiError(404, 'The routine does not exist.', ERRORS.notFound, {
        resource: 'routine',
        identifier: input.routineId,
      });
    }
    ensureClientExists(input.clientId);
    const enrolled = state.enrollments.some(
      (row) => row.clientId === input.clientId && row.programId === routine.programId,
    );
    if (!enrolled) {
      throw new ApiError(
        409,
        "The client is not enrolled in the routine's workout program.",
        ERRORS.notEnrolled,
      );
    }
    if (
      state.assignments.some(
        (row) => row.clientId === input.clientId && row.routineId === input.routineId,
      )
    ) {
      throw new ApiError(
        409,
        'The routine has already been assigned to this client.',
        ERRORS.duplicate,
        { resource: 'assignment', existing: null },
      );
    }
    state.assignments = [...state.assignments, { ...input, id: String(state.nextAssignmentId) }];
    state.nextAssignmentId += 1;
    return resolve(undefined);
  },
};

/**
 * Restores the initial demo data.
 *
 * @remarks
 * The store lives at module level, so tests call this in `beforeEach` to keep
 * one test's changes from leaking into the next.
 */
export function resetRoutineAssignmentApiMock(): void {
  state = createInitialState();
}
