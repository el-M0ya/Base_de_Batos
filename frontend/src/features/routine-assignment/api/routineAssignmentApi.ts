import { accountNamesApi } from '../../../shared/api/accountNamesApi';
import { httpClient } from '../../../shared/api/httpClient';
import { loadClientOptions, loadProgramOptions } from '../../../shared/api/staffOptions';
import { routineName } from '../../../shared/i18n/routineName';
import type { StaffRole } from '../../../shared/types/roles';
import type { RoutineStatus } from '../../../shared/types/routine';
import type {
  AssignableRoutine,
  AssignmentInput,
  AssignmentOptions,
  ClientAssignment,
  ProgramOption,
  RoutineAssignmentApi,
  RoutineIntensity,
} from './types';

/** Assignment endpoints (E8-02); trainers may use them once backend issue #204 lands. */
const ASSIGNMENTS_ENDPOINT = '/assignments';
/**
 * Routine list for administrators (every routine) and trainers (their
 * authorized programs). Proposed in backend issue #204.
 */
const ROUTINES_ENDPOINT = '/routines';
/** Enrollment endpoints (E5-04). */
const ENROLMENTS_ENDPOINT = '/enrolments';
/** Workout programs, used to name programs; open to every signed-in user. */
const PROGRAMS_ENDPOINT = '/training-programs';

/** Identifier as the backend sends it (`INTEGER` columns arrive as numbers). */
type RawId = string | number;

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
  parameters?: {
    total_exercises: number;
    /** Uppercase `IntensityLevel`: `LOW`, `MEDIUM` or `HIGH`. */
    intensity_level: string;
    cardio_ratio: string;
    strength_ratio: string;
    flexibility_ratio: string;
  };
}

/** Program and trainer names indexed by id, to put names on the routines. */
interface Directory {
  programs: ReadonlyMap<string, string>;
  trainers: ReadonlyMap<string, string>;
}

/** Loads every program name, indexed by id. */
async function loadProgramNames(): Promise<Map<string, string>> {
  const programs = await httpClient.get<RawProgram[]>(PROGRAMS_ENDPOINT);
  return new Map(programs.map((program) => [String(program.id_workout_program), program.name]));
}

/**
 * Loads the names of the given trainers, indexed by id.
 *
 * @remarks
 * Uses the account names lookup of backend issue #223, open to trainers,
 * because `GET /users` is administrator-only. If it fails, the routines are
 * still listed and the creator shows as "#id".
 *
 * @param ids - Trainer ids to name.
 */
async function loadTrainerNames(ids: readonly number[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  try {
    const rows = await accountNamesApi.listNames(ids);
    return new Map(rows.map((row) => [String(row.id), row.name]));
  } catch {
    return new Map();
  }
}

/** Name shown for a record whose user or program is missing from the directory. */
function unknownName(id: string): string {
  return `#${id}`;
}

/** Sorts by display name, following Spanish alphabetical order. */
function byName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, 'es');
}

/** Maps a proposed routine summary to the frontend model, with names. */
function mapRoutine(raw: RawRoutineSummary, directory: Directory): AssignableRoutine {
  const programId = String(raw.id_workout_program);
  const creatorId = String(raw.id_trainer_creator);
  return {
    id: String(raw.id_routine),
    name: routineName(raw.name, raw.id_routine),
    programId,
    programName: directory.programs.get(programId) ?? unknownName(programId),
    creatorName: directory.trainers.get(creatorId) ?? unknownName(creatorId),
    creationDate: raw.creation_date,
    // Backend enums: the values match the frontend unions.
    status: raw.status.toUpperCase() as RoutineStatus,
    ...(raw.parameters
      ? {
          totalExercises: raw.parameters.total_exercises,
          intensity: raw.parameters.intensity_level.toUpperCase() as RoutineIntensity,
          distribution: {
            strength: Number(raw.parameters.strength_ratio),
            cardio: Number(raw.parameters.cardio_ratio),
            flexibility: Number(raw.parameters.flexibility_ratio),
          },
        }
      : {}),
  };
}

async function loadTrainerRoutines(): Promise<RawRoutineSummary[]> {
  const [own, programs] = await Promise.all([
    httpClient.get<RawRoutineSummary[]>(ROUTINES_ENDPOINT, { params: { creator: 'me' } }),
    loadProgramOptions('trainer'),
  ]);
  const visible = new Set(programs.map((p) => p.id));
  const peers = await Promise.all(
    programs.map((p) => httpClient.get<RawRoutineSummary[]>(`/training-programs/${p.id}/routines`)),
  );
  const unique = new Map<string, RawRoutineSummary>();
  for (const row of [...own, ...peers.flat()]) {
    if (row.id_routine != null && visible.has(String(row.id_workout_program)))
      unique.set(String(row.id_routine), row);
  }
  return [...unique.values()];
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
 * `GET /clients` and `GET /routines` are proposed in backend issue #204 and
 * fail until it lands; the other endpoints exist on `main`. The server reads
 * the role from the token, so only `getOptions` uses `role`: it picks which
 * programs to offer.
 */
export const routineAssignmentApi: RoutineAssignmentApi = {
  /** Loads active clients and the programs the role works with. */
  async getOptions(role: StaffRole): Promise<AssignmentOptions> {
    const [clients, programs] = await Promise.all([loadClientOptions(), loadProgramOptions(role)]);
    return { clients, programs };
  },

  /** Lists the routines the server lets the user see, with names, newest first. */
  async listRoutines(role: StaffRole): Promise<AssignableRoutine[]> {
    const [records, programs] = await Promise.all([
      role === 'trainer'
        ? loadTrainerRoutines()
        : httpClient.get<RawRoutineSummary[]>(ROUTINES_ENDPOINT),
      loadProgramNames(),
    ]);
    const creatorIds = [...new Set(records.map((record) => Number(record.id_trainer_creator)))];
    const directory: Directory = { programs, trainers: await loadTrainerNames(creatorIds) };
    return records.map((record) => mapRoutine(record, directory)).sort(newestFirst);
  },

  /** Lists the programs the client is enrolled in, sorted by name. */
  async listClientPrograms(_role: StaffRole, clientId: string): Promise<ProgramOption[]> {
    const [records, names] = await Promise.all([
      httpClient.get<RawEnrolment[]>(
        `${ENROLMENTS_ENDPOINT}/client/${encodeURIComponent(clientId)}`,
      ),
      loadProgramNames(),
    ]);
    return records
      .map((record) => {
        const id = String(record.id_workout_program);
        return { id, name: names.get(id) ?? unknownName(id) };
      })
      .sort(byName);
  },

  /** Lists the client's active assignments in the backend's order (newest first). */
  async listClientAssignments(_role: StaffRole, clientId: string): Promise<ClientAssignment[]> {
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
