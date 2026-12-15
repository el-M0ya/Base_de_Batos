import { ApiError } from '../../../shared/api/apiError';
import type { StaffRole } from '../../../shared/types/roles';
import { isIsoDate } from '../../../shared/utils/isoDate';
import {
  PROGRAM_ACCESS_ERROR_CODES as ERRORS,
  type AuthorizationFilter,
  type AuthorizationInput,
  type AuthorizationKey,
  type ClientEnrollment,
  type EnrollmentInput,
  type EnrollmentOptions,
  type PersonOption,
  type ProgramAccessApi,
  type ProgramAccessOptions,
  type ProgramOption,
  type TrainerAuthorization,
} from './types';

// Trainer and client ids match the demo users of `shared/auth/authApi.mock.ts`
// (`user-<email>`) and the adjustment mock, so the demo stays consistent.
const DEMO_TRAINER_ID = 'user-trainer@forjafit.demo';
const DEMO_CHIEF_ID = 'user-chief@forjafit.demo';
const DEMO_CLIENT_ID = 'user-client@forjafit.demo';

/**
 * Programs a signed-in trainer works with in the demo.
 *
 * @remarks
 * The mock does not know which trainer is signed in, so every trainer gets
 * the demo trainer's authorizations below (program-1 and program-2). The
 * server scopes by the real trainer (#204).
 */
const DEMO_TRAINER_PROGRAM_IDS: readonly string[] = ['program-1', 'program-2'];

/** Trainer or client account; inactive ones keep their records but are not offered. */
interface MockPerson extends PersonOption {
  active: boolean;
}

/** Everything the mock stores; rebuilt from scratch by `resetProgramAccessApiMock`. */
interface MockState {
  trainers: MockPerson[];
  clients: MockPerson[];
  programs: ProgramOption[];
  /** `authorises` rows. */
  authorizations: AuthorizationInput[];
  /** `inscribed` rows. */
  enrollments: EnrollmentInput[];
}

/**
 * Initial demo data.
 *
 * @remarks
 * The authorizations cover every period status (active, scheduled, expired)
 * and Elena Valdés has no enrollments, so both screens show all their states.
 */
function createInitialState(): MockState {
  return {
    trainers: [
      { id: DEMO_TRAINER_ID, name: 'Marcos García', email: 'trainer@forjafit.demo', active: true },
      { id: DEMO_CHIEF_ID, name: 'Ana Lorente', email: 'chief@forjafit.demo', active: true },
      { id: 'trainer-3', name: 'Luis Pardo', email: 'luis.pardo@forjafit.demo', active: false },
    ],
    clients: [
      { id: DEMO_CLIENT_ID, name: 'Rodrigo Ramos', email: 'client@forjafit.demo', active: true },
      { id: 'client-2', name: 'Carlos Mendieta', email: 'carlos@forjafit.demo', active: true },
      { id: 'client-3', name: 'Elena Valdés', email: 'elena@forjafit.demo', active: true },
      { id: 'client-4', name: 'Sofía Herrera', email: 'inactive@forjafit.demo', active: false },
    ],
    programs: [
      {
        id: 'program-1',
        name: 'Fuerza de tren superior',
      },
      {
        id: 'program-2',
        name: 'Hipertrofia general',
      },
      {
        id: 'program-3',
        name: 'Movilidad y recuperación',
      },
      {
        id: 'program-4',
        name: 'Resistencia cardiovascular',
      },
    ],
    authorizations: [
      {
        trainerId: DEMO_TRAINER_ID,
        programId: 'program-1',
        scope: 'generate',
        startDate: '2026-09-01',
        endDate: null,
      },
      {
        trainerId: DEMO_TRAINER_ID,
        programId: 'program-2',
        scope: 'generate',
        startDate: '2027-02-01',
        endDate: null,
      },
      {
        trainerId: DEMO_CHIEF_ID,
        programId: 'program-1',
        scope: 'both',
        startDate: '2026-09-01',
        endDate: '2027-08-31',
      },
      {
        trainerId: DEMO_CHIEF_ID,
        programId: 'program-3',
        scope: 'validate',
        startDate: '2026-01-01',
        endDate: '2026-06-30',
      },
      {
        trainerId: 'trainer-3',
        programId: 'program-4',
        scope: 'generate',
        startDate: '2025-09-01',
        endDate: '2026-03-31',
      },
    ],
    enrollments: [
      { clientId: DEMO_CLIENT_ID, programId: 'program-1', enrollmentDate: '2026-09-01' },
      { clientId: DEMO_CLIENT_ID, programId: 'program-3', enrollmentDate: '2026-10-15' },
      { clientId: 'client-2', programId: 'program-2', enrollmentDate: '2026-09-10' },
    ],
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

/** Form option of a person, without the mock-only `active` flag. */
function toOption({ id, name, email }: MockPerson): PersonOption {
  return { id, name, email };
}

/** Whether the role sees records of a program: administrators see them all. */
function canSeeProgram(role: StaffRole, programId: string): boolean {
  return role === 'administrator' || DEMO_TRAINER_PROGRAM_IDS.includes(programId);
}

/** Finds a trainer, client or program by id. */
function findById<T extends { id: string }>(items: readonly T[], id: string): T | undefined {
  return items.find((item) => item.id === id);
}

/** Returns whether an authorization row has the given key. */
function sameKey(row: AuthorizationKey, key: AuthorizationKey): boolean {
  return row.trainerId === key.trainerId && row.programId === key.programId;
}

/** Rejects missing or impossible dates and an end date before the start date (422). */
function ensureValidPeriod(startDate: string, endDate: string | null): void {
  if (!isIsoDate(startDate) || (endDate !== null && !isIsoDate(endDate))) {
    throw new ApiError(422, 'The dates must be valid calendar dates.', ERRORS.invalidDate);
  }
  if (endDate !== null && endDate < startDate) {
    throw new ApiError(422, 'The end date cannot precede the start date.', ERRORS.invalidDateRange);
  }
}

/** Adds the trainer and program names to an authorization row. */
function withNames(row: AuthorizationInput): TrainerAuthorization {
  return {
    ...row,
    trainerName: findById(state.trainers, row.trainerId)?.name ?? `#${row.trainerId}`,
    programName: findById(state.programs, row.programId)?.name ?? `#${row.programId}`,
  };
}

/**
 * In-memory program-access API used for the static demo and the tests.
 *
 * @remarks
 * It answers with the same statuses as the backend: 409 for duplicates, 422
 * for invalid dates and, on authorizations, for unknown trainers or programs
 * (a foreign-key error there), and 404 for unknown enrollment references.
 */
export const programAccessApiMock: ProgramAccessApi = {
  /** Returns active trainers and clients plus every program, sorted by name. */
  getOptions(): Promise<ProgramAccessOptions> {
    return resolve({
      trainers: state.trainers
        .filter((person) => person.active)
        .map(toOption)
        .sort(byName),
      clients: state.clients
        .filter((person) => person.active)
        .map(toOption)
        .sort(byName),
      programs: [...state.programs].sort(byName),
    });
  },

  /** Returns active clients and the role's programs, sorted by name. */
  getEnrollmentOptions(role: StaffRole): Promise<EnrollmentOptions> {
    return resolve({
      clients: state.clients
        .filter((person) => person.active)
        .map(toOption)
        .sort(byName),
      programs: state.programs.filter((program) => canSeeProgram(role, program.id)).sort(byName),
    });
  },

  /** Returns the matching authorizations, sorted by trainer and program name. */
  listAuthorizations(filter: AuthorizationFilter): Promise<TrainerAuthorization[]> {
    return resolve(
      state.authorizations
        .filter(
          (row) =>
            (filter.trainerId === undefined || row.trainerId === filter.trainerId) &&
            (filter.programId === undefined || row.programId === filter.programId),
        )
        .map(withNames)
        .sort(
          (a, b) =>
            a.trainerName.localeCompare(b.trainerName, 'es') ||
            a.programName.localeCompare(b.programName, 'es'),
        ),
    );
  },

  /** Creates an authorization after the backend's checks. */
  async createAuthorization(input: AuthorizationInput): Promise<void> {
    ensureValidPeriod(input.startDate, input.endDate);
    if (!findById(state.trainers, input.trainerId) || !findById(state.programs, input.programId)) {
      throw new ApiError(
        422,
        'The trainer or the program does not exist.',
        ERRORS.referenceNotFound,
      );
    }
    if (state.authorizations.some((row) => sameKey(row, input))) {
      throw new ApiError(
        409,
        'This trainer already has an authorization for this program.',
        ERRORS.duplicate,
      );
    }
    state.authorizations = [...state.authorizations, { ...input }];
    return resolve(undefined);
  },

  /** Replaces the scope and period of an existing authorization. */
  async updateAuthorization(input: AuthorizationInput): Promise<void> {
    if (!state.authorizations.some((row) => sameKey(row, input))) {
      throw new ApiError(404, 'Authorization not found.', ERRORS.authorizationNotFound);
    }
    ensureValidPeriod(input.startDate, input.endDate);
    state.authorizations = state.authorizations.map((row) =>
      sameKey(row, input) ? { ...input } : row,
    );
    return resolve(undefined);
  },

  /** Revokes an authorization. */
  async deleteAuthorization(key: AuthorizationKey): Promise<void> {
    if (!state.authorizations.some((row) => sameKey(row, key))) {
      throw new ApiError(404, 'Authorization not found.', ERRORS.authorizationNotFound);
    }
    state.authorizations = state.authorizations.filter((row) => !sameKey(row, key));
    return resolve(undefined);
  },

  /** Returns the client's enrollments the role sees, newest first. */
  async listClientEnrollments(role: StaffRole, clientId: string): Promise<ClientEnrollment[]> {
    const client = findById(state.clients, clientId);
    if (!client) {
      throw new ApiError(404, 'Client not found.', ERRORS.referenceNotFound);
    }
    return resolve(
      state.enrollments
        .filter((row) => row.clientId === clientId && canSeeProgram(role, row.programId))
        .map((row) => {
          return {
            ...row,
            clientName: client.name,
            programName: findById(state.programs, row.programId)?.name ?? `#${row.programId}`,
          };
        })
        .sort((a, b) => b.enrollmentDate.localeCompare(a.enrollmentDate)),
    );
  },

  /** Enrolls a client after the backend's checks, in the same order. */
  async createEnrollment(input: EnrollmentInput): Promise<void> {
    if (!isIsoDate(input.enrollmentDate)) {
      throw new ApiError(422, 'The enrollment date must be a valid date.', ERRORS.invalidDate);
    }
    if (!findById(state.clients, input.clientId)) {
      throw new ApiError(404, 'Client not found.', ERRORS.referenceNotFound);
    }
    if (!findById(state.programs, input.programId)) {
      throw new ApiError(404, 'Workout program not found.', ERRORS.referenceNotFound);
    }
    if (
      state.enrollments.some(
        (row) => row.clientId === input.clientId && row.programId === input.programId,
      )
    ) {
      throw new ApiError(
        409,
        'The client is already enrolled in this workout program.',
        ERRORS.duplicate,
      );
    }
    state.enrollments = [...state.enrollments, { ...input }];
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
export function resetProgramAccessApiMock(): void {
  state = createInitialState();
}
