import { httpClient } from '../../../shared/api/httpClient';
import { routineName } from '../../../shared/i18n/routineName';
import type { RoutineStatus } from '../../../shared/types/routine';
import type { PersonOption } from '../../../shared/types/users';
import type {
  AssignableRoutine,
  AssignmentInput,
  AssignmentOptions,
  ClientAssignment,
  ProgramOption,
  RoutineAssignmentApi,
  RoutineIntensity,
} from './types';

/** Assignment endpoints (E8-02); creating one requires the administrator role. */
const ASSIGNMENTS_ENDPOINT = '/assignments';
/**
 * Routine list for administrators. Proposed, not in the backend yet: see
 * `docs/frontend/routine-assignment.md`.
 */
const ROUTINES_ENDPOINT = '/routines';
/** Enrollment endpoints (E5-04). */
const ENROLMENTS_ENDPOINT = '/enrolments';
/** User accounts, used to list clients and name trainers. */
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
}

/** `EnrolmentOutputDTO` fields this feature reads. */
interface RawEnrolment {
  id_workout_program: RawId;
}

/** `AssignmentResponse` as returned by the backend. */
interface RawAssignment {
  id_assignment: RawId;
  id_routine: RawId;
  id_client: RawId;
  assignment_date: string;
  end_date: string | null;
}

/**
 * Routine summary of the proposed `GET /routines`.
 *
 * @remarks
 * Same fields as the backend's `RoutineResponse` without the composition and
 * structure. Ratios are decimal strings with percentages (e.g. `"50.00"`).
 */
interface RawRoutineSummary {
  id_routine: RawId;
  /** Sent once backend issue #241 is done; until then the routine shows "Rutina #id". */
  name?: string | null;
  id_workout_program: RawId;
  id_trainer_creator: RawId;
  creation_date: string;
  /** Uppercase `RoutineStatus`, e.g. `APPROVED`. */
  status: string;
  parameters: {
    total_exercises: number;
    /** Uppercase `IntensityLevel`: `LOW`, `MEDIUM` or `HIGH`. */
    intensity_level: string;
    cardio_ratio: string;
    strength_ratio: string;
    flexibility_ratio: string;
  };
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

/** Maps a program to its option. */
function toProgramOption(program: RawProgram): ProgramOption {
  return { id: String(program.id_workout_program), name: program.name };
}

/** Maps a proposed routine summary to the frontend model, with names. */
function mapRoutine(raw: RawRoutineSummary, directory: Directory): AssignableRoutine {
  const programId = String(raw.id_workout_program);
  const creatorId = String(raw.id_trainer_creator);
  return {
    id: String(raw.id_routine),
    name: routineName(raw.name, raw.id_routine),
    programId,
    programName: directory.programs.get(programId)?.name ?? unknownName(programId),
    creatorName: directory.users.get(creatorId)?.name ?? unknownName(creatorId),
    creationDate: raw.creation_date,
    // Backend enums: the values match the frontend unions.
    status: raw.status.toUpperCase() as RoutineStatus,
    totalExercises: raw.parameters.total_exercises,
    intensity: raw.parameters.intensity_level.toUpperCase() as RoutineIntensity,
    distribution: {
      strength: Number(raw.parameters.strength_ratio),
      cardio: Number(raw.parameters.cardio_ratio),
      flexibility: Number(raw.parameters.flexibility_ratio),
    },
  };
}

/** Newest routine first; the higher id breaks ties on the same day. */
function newestFirst(a: AssignableRoutine, b: AssignableRoutine): number {
  return (
    b.creationDate.localeCompare(a.creationDate) ||
    b.id.localeCompare(a.id, undefined, { numeric: true })
  );
}

/**
 * Real HTTP implementation of the routine assignment API.
 *
 * @remarks
 * `listRoutines` targets the proposed `GET /routines`; until the backend adds
 * it, that call fails and the screen shows its error state. The other
 * endpoints exist on `main`.
 */
export const routineAssignmentApi: RoutineAssignmentApi = {
  /** Loads active clients and every program. */
  async getOptions(): Promise<AssignmentOptions> {
    const directory = await loadDirectory();
    const clients = [...directory.users.values()]
      .filter((user) => user.active && user.role.toUpperCase() === 'CLIENT')
      .map((user): PersonOption => ({
        id: String(user.id_user),
        name: user.name,
        email: user.email,
      }))
      .sort(byName);
    return {
      clients,
      programs: [...directory.programs.values()].map(toProgramOption).sort(byName),
    };
  },

  /** Lists every routine with program and creator names, newest first. */
  async listRoutines(): Promise<AssignableRoutine[]> {
    const [records, directory] = await Promise.all([
      httpClient.get<RawRoutineSummary[]>(ROUTINES_ENDPOINT),
      loadDirectory(),
    ]);
    return records.map((record) => mapRoutine(record, directory)).sort(newestFirst);
  },

  /** Lists the programs the client is enrolled in, sorted by name. */
  async listClientPrograms(clientId: string): Promise<ProgramOption[]> {
    const [records, programs] = await Promise.all([
      httpClient.get<RawEnrolment[]>(
        `${ENROLMENTS_ENDPOINT}/client/${encodeURIComponent(clientId)}`,
      ),
      httpClient.get<RawProgram[]>(PROGRAMS_ENDPOINT),
    ]);
    const names = new Map(programs.map((program) => [String(program.id_workout_program), program]));
    return records
      .map((record) => {
        const id = String(record.id_workout_program);
        return { id, name: names.get(id)?.name ?? unknownName(id) };
      })
      .sort(byName);
  },

  /** Lists the client's active assignments in the backend's order (newest first). */
  async listClientAssignments(clientId: string): Promise<ClientAssignment[]> {
    const records = await httpClient.get<RawAssignment[]>(
      `${ASSIGNMENTS_ENDPOINT}/client/${encodeURIComponent(clientId)}`,
    );
    return records.map((record) => ({
      id: String(record.id_assignment),
      routineId: String(record.id_routine),
      startDate: record.assignment_date,
      endDate: record.end_date,
    }));
  },

  /** Assigns a routine to a client. */
  async createAssignment(input: AssignmentInput): Promise<void> {
    await httpClient.post<RawAssignment>(ASSIGNMENTS_ENDPOINT, {
      id_routine: Number(input.routineId),
      id_client: Number(input.clientId),
      assignment_date: input.startDate,
      end_date: input.endDate,
    });
  },
};
