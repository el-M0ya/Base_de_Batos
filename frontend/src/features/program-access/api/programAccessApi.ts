import { httpClient } from '../../../shared/api/httpClient';
import { loadClientOptions, loadProgramOptions } from '../../../shared/api/staffOptions';
import type { StaffRole } from '../../../shared/types/roles';
import {
  loadUserProgramDirectory,
  type DirectoryProgram,
  type DirectoryUser,
  type UserProgramDirectory,
} from '../../../shared/api/adminReportOptions';
import {
  scopeAllows,
  scopeFromPermissions,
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

/** Administrative authorization endpoints (E5-03, admin only). */
const AUTHORISATIONS_ENDPOINT = '/authorisations';
/** Enrollment endpoints (E5-04); trainers may use them once backend issue #204 lands. */
const ENROLMENTS_ENDPOINT = '/enrolments';
/** Workout programs, used to name programs; open to every signed-in user. */
const PROGRAMS_ENDPOINT = '/training-programs';
/** Identifier as the backend sends it (`INTEGER` columns arrive as numbers). */
type RawId = string | number;

/** User directory fields already normalized by the shared loader. */
type RawUser = DirectoryUser;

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
type Directory = UserProgramDirectory;

/** Loads users and programs in parallel and indexes them by id. */
async function loadDirectory(): Promise<Directory> {
  return loadUserProgramDirectory();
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

/** Maps a backend authorization to the frontend model, with names. */
function mapAuthorization(raw: RawAuthorisation, directory: Directory): TrainerAuthorization {
  const trainerId = String(raw.id_trainer);
  const programId = String(raw.id_workout_program);
  return {
    trainerId,
    trainerName: directory.users.get(trainerId)?.name ?? unknownName(trainerId),
    programId,
    programName: directory.programs.get(programId)?.name ?? unknownName(programId),
    // The backend rejects authorizations without permissions, so `null` cannot arrive.
    scope: scopeFromPermissions(raw.can_generate, raw.can_validate) ?? 'validate',
    startDate: raw.start_date,
    endDate: raw.end_date,
  };
}

/** Client and program names indexed by id, to put names on the enrollments. */
interface EnrollmentDirectory {
  clients: ReadonlyMap<string, string>;
  programs: ReadonlyMap<string, string>;
}

/**
 * Loads client and program names for the enrollment list.
 *
 * @remarks
 * Uses `GET /clients` instead of `GET /users`, which is administrator-only,
 * so trainers can read the list too (#204).
 */
async function loadEnrollmentDirectory(): Promise<EnrollmentDirectory> {
  const [clients, programs] = await Promise.all([
    loadClientOptions(),
    httpClient.get<DirectoryProgram[]>(PROGRAMS_ENDPOINT),
  ]);
  return {
    clients: new Map(clients.map((client) => [client.id, client.name])),
    programs: new Map(
      programs.map((program) => [String(program.id_workout_program), program.name]),
    ),
  };
}

/** Maps a backend enrollment to the frontend model, with names. */
function mapEnrollment(raw: RawEnrolment, directory: EnrollmentDirectory): ClientEnrollment {
  const clientId = String(raw.id_client);
  const programId = String(raw.id_workout_program);
  return {
    clientId,
    clientName: directory.clients.get(clientId) ?? unknownName(clientId),
    programId,
    programName: directory.programs.get(programId) ?? unknownName(programId),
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
    can_generate: scopeAllows(input.scope, 'generate'),
    can_validate: scopeAllows(input.scope, 'validate'),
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
 * The backend only returns ids, so every list also loads names. The
 * authorization endpoints require the administrator role and read names from
 * `/users`; the enrollment endpoints are for administrators and, once backend
 * issue #204 lands, trainers, so they read names from the proposed
 * `GET /clients` (see `docs/frontend/program-access.md`).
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
        }))
        .sort(byName),
    };
  },

  /** Loads active clients and the programs the role may enroll them in. */
  async getEnrollmentOptions(role: StaffRole): Promise<EnrollmentOptions> {
    const [clients, programs] = await Promise.all([loadClientOptions(), loadProgramOptions(role)]);
    return { clients, programs };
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

  /** Lists the client's enrollments the server lets the user see, newest first. */
  async listClientEnrollments(_role: StaffRole, clientId: string): Promise<ClientEnrollment[]> {
    const [records, directory] = await Promise.all([
      httpClient.get<RawEnrolment[]>(
        `${ENROLMENTS_ENDPOINT}/client/${encodeURIComponent(clientId)}`,
      ),
      loadEnrollmentDirectory(),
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
