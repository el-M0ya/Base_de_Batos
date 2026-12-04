import { httpClient } from '../../../shared/api/httpClient';
import type {
  AuthorizationFilter,
  AuthorizationInput,
  AuthorizationKey,
  AuthorizationScope,
  ClientEnrollment,
  EnrollmentInput,
  PersonOption,
  ProgramAccessApi,
  ProgramAccessOptions,
  ProgramOption,
  TrainerAuthorization,
} from './types';

/** Administrative authorization endpoints (E5-03, admin only). */
const AUTHORISATIONS_ENDPOINT = '/authorisations';
/** Enrollment endpoints (E5-04). */
const ENROLMENTS_ENDPOINT = '/enrolments';
/** User accounts, used to name trainers and clients. */
const USERS_ENDPOINT = '/users';
/** Workout programs, used to name programs. */
const PROGRAMS_ENDPOINT = '/training-programs';

/** Identifier as the backend sends it (`INTEGER` columns arrive as numbers). */
type RawId = string | number;

/** `UserResponse` fields this feature reads. */
interface RawUser {
  id_user: RawId;
  name: string;
  email: string;
  /** Uppercase role: `ADMINISTRATOR`, `TRAINER` or `CLIENT`. */
  role: string;
  active: boolean;
}

/** `TrainingProgramOutputDTO` fields this feature reads. */
interface RawProgram {
  id_workout_program: RawId;
  name: string;
  objective: string;
}

/** `AuthorisationOutput` as returned by the backend. */
interface RawAuthorisation {
  id_trainer: RawId;
  id_workout_program: RawId;
  can_generate: boolean;
  can_validate: boolean;
  start_date: string;
  end_date: string | null;
}

/** `EnrolmentOutputDTO` as returned by the backend. */
interface RawEnrolment {
  id_client: RawId;
  id_workout_program: RawId;
  enrollment_date: string;
}

/** Users and programs indexed by id, to put names on the records. */
interface Directory {
  users: ReadonlyMap<string, RawUser>;
  programs: ReadonlyMap<string, RawProgram>;
}

/** Loads users and programs in parallel and indexes them by id. */
async function loadDirectory(): Promise<Directory> {
  const [users, programs] = await Promise.all([
    httpClient.get<RawUser[]>(USERS_ENDPOINT),
    httpClient.get<RawProgram[]>(PROGRAMS_ENDPOINT),
  ]);
  return {
    users: new Map(users.map((user) => [String(user.id_user), user])),
    programs: new Map(programs.map((program) => [String(program.id_workout_program), program])),
  };
}

/** Name shown for a record whose user or program is missing from the directory. */
function unknownName(id: string): string {
  return `#${id}`;
}

/** Sorts by display name, following Spanish alphabetical order. */
function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'es');
}

/** Active users with the given backend role, as form options. */
function peopleWithRole(users: readonly RawUser[], role: string): PersonOption[] {
  return users
    .filter((user) => user.active && user.role.toUpperCase() === role)
    .map((user) => ({ id: String(user.id_user), name: user.name, email: user.email }))
    .sort(byName);
}

/** Converts the backend flags into a scope; the backend never stores both as false. */
function scopeFromFlags(canGenerate: boolean, canValidate: boolean): AuthorizationScope {
  if (canGenerate && canValidate) return 'both';
  return canGenerate ? 'generate' : 'validate';
}

/** Maps a backend authorization to the frontend model, with names. */
function mapAuthorization(raw: RawAuthorisation, directory: Directory): TrainerAuthorization {
  const trainerId = String(raw.id_trainer);
  const programId = String(raw.id_workout_program);
  return {
    trainerId,
    trainerName: directory.users.get(trainerId)?.name ?? unknownName(trainerId),
    programId,
    programName: directory.programs.get(programId)?.name ?? unknownName(programId),
    scope: scopeFromFlags(raw.can_generate, raw.can_validate),
    startDate: raw.start_date,
    endDate: raw.end_date,
  };
}

/** Maps a backend enrollment to the frontend model, with names. */
function mapEnrollment(raw: RawEnrolment, directory: Directory): ClientEnrollment {
  const clientId = String(raw.id_client);
  const programId = String(raw.id_workout_program);
  const program = directory.programs.get(programId);
  return {
    clientId,
    clientName: directory.users.get(clientId)?.name ?? unknownName(clientId),
    programId,
    programName: program?.name ?? unknownName(programId),
    programObjective: program?.objective ?? '',
    enrollmentDate: raw.enrollment_date,
  };
}

/**
 * Builds the `AuthorisationInput` body.
 *
 * @remarks
 * The backend forbids extra fields and requires the ids in the body even on
 * PUT, where they must match the path.
 */
function authorisationBody(input: AuthorizationInput): RawAuthorisation {
  return {
    id_trainer: Number(input.trainerId),
    id_workout_program: Number(input.programId),
    can_generate: input.scope !== 'validate',
    can_validate: input.scope !== 'generate',
    start_date: input.startDate,
    end_date: input.endDate,
  };
}

/** Builds `/authorisations/<trainer>/<program>` with both ids safely encoded. */
function authorisationPath(key: AuthorizationKey): string {
  return `${AUTHORISATIONS_ENDPOINT}/${encodeURIComponent(key.trainerId)}/${encodeURIComponent(key.programId)}`;
}

/**
 * Real HTTP implementation of the program-access API.
 *
 * @remarks
 * The backend only returns ids, so every list also loads `/users` and
 * `/training-programs` to show names. The authorization endpoints require
 * the administrator role; the enrollment endpoints do not check it yet (see
 * `docs/frontend/program-access.md`).
 */
export const programAccessApi: ProgramAccessApi = {
  /** Loads active trainers and clients plus every program. */
  async getOptions(): Promise<ProgramAccessOptions> {
    const directory = await loadDirectory();
    const users = [...directory.users.values()];
    return {
      trainers: peopleWithRole(users, 'TRAINER'),
      clients: peopleWithRole(users, 'CLIENT'),
      programs: [...directory.programs.values()]
        .map((program): ProgramOption => ({
          id: String(program.id_workout_program),
          name: program.name,
          objective: program.objective,
        }))
        .sort(byName),
    };
  },

  /** Lists authorizations, filtered on the backend, sorted by trainer and program. */
  async listAuthorizations(filter: AuthorizationFilter): Promise<TrainerAuthorization[]> {
    const [records, directory] = await Promise.all([
      httpClient.get<RawAuthorisation[]>(AUTHORISATIONS_ENDPOINT, {
        params: {
          id_trainer: filter.trainerId === undefined ? undefined : Number(filter.trainerId),
          id_workout_program: filter.programId === undefined ? undefined : Number(filter.programId),
        },
      }),
      loadDirectory(),
    ]);
    return records
      .map((record) => mapAuthorization(record, directory))
      .sort(
        (a, b) =>
          a.trainerName.localeCompare(b.trainerName, 'es') ||
          a.programName.localeCompare(b.programName, 'es'),
      );
  },

  /** Creates an authorization. */
  async createAuthorization(input: AuthorizationInput): Promise<void> {
    await httpClient.post<RawAuthorisation>(AUTHORISATIONS_ENDPOINT, authorisationBody(input));
  },

  /** Replaces the scope and period of an authorization. */
  async updateAuthorization(input: AuthorizationInput): Promise<void> {
    await httpClient.put<RawAuthorisation>(authorisationPath(input), authorisationBody(input));
  },

  /** Revokes an authorization. */
  async deleteAuthorization(key: AuthorizationKey): Promise<void> {
    await httpClient.delete<undefined>(authorisationPath(key));
  },

  /** Lists a client's enrollments, newest first. */
  async listClientEnrollments(clientId: string): Promise<ClientEnrollment[]> {
    const [records, directory] = await Promise.all([
      httpClient.get<RawEnrolment[]>(
        `${ENROLMENTS_ENDPOINT}/client/${encodeURIComponent(clientId)}`,
      ),
      loadDirectory(),
    ]);
    return records
      .map((record) => mapEnrollment(record, directory))
      .sort((a, b) => b.enrollmentDate.localeCompare(a.enrollmentDate));
  },

  /** Enrolls a client in a program. */
  async createEnrollment(input: EnrollmentInput): Promise<void> {
    await httpClient.post<RawEnrolment>(ENROLMENTS_ENDPOINT, {
      id_client: Number(input.clientId),
      id_workout_program: Number(input.programId),
      enrollment_date: input.enrollmentDate,
    });
  },
};
