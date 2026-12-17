import { httpClient } from './httpClient';
import { routineName } from '../i18n/routineName';
import type {
  ReplaceRoutineInput,
  ReplaceRoutineOutput,
  ResubmitRoutineInput,
  ResubmitRoutineOutput,
  ReviewRoutineInput,
  ReviewRoutineOutput,
  Routine,
  RoutineSummary,
  RoutineValidation,
  RoutineStructureBlock,
  AuthorizedRoutineProgram,
  GenerateRoutineInput,
  RoutineExerciseType,
} from '../types/routine';

/** Base path for all routine endpoints (E6-03, E7-03). */
const ROUTINES_ENDPOINT = '/routines';

/**
 * Contract consumed by the routines and routine-review features.
 *
 * @remarks
 * The real implementation covers the authorized-program list from E6-05,
 * routine retrieval from E6-03, and review/replacement operations from E7-03.
 * The mock implementation (`routines.mock.ts`) reproduces the same contract
 * for local development and the static demo. Features only depend on this
 * interface, never on a concrete implementation.
 */
export interface RoutineApi {
  /** Lists programs with an active authorization for the authenticated trainer. */
  listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]>;
  /** Lists routines available through a training program. */
  listByProgram(programId: number): Promise<RoutineSummary[]>;
  /** Lists routines pending review that the authenticated reviewer may validate. */
  listPending(): Promise<RoutineSummary[]>;
  /** Lists all routines created by the authenticated trainer (for /routines/creator). */
  listByCreator(): Promise<RoutineSummary[]>;
  /** Retrieves a complete routine by identifier (header, parameters, composition, JSONB structure). */
  getRoutine(id: number): Promise<Routine>;
  /** Retrieves the active routine assigned to the identified client. */
  getActiveRoutineForClient(clientId: string): Promise<Routine>;
  /** Generates a routine automatically for a program; it starts as a draft (E6-03). */
  generateRoutine(input: GenerateRoutineInput): Promise<Routine>;
  /** Registers an approval or rejection decision for a pending routine. */
  reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput>;
  /** Requests a successor routine and marks the reviewed one as replaced. */
  replaceRoutine(id: number, input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput>;
  /** Retrieves the validation history of a routine. */
  listValidations(id: number): Promise<RoutineValidation[]>;
  /** Resubmits a rejected routine for a new review cycle. */
  resubmitRoutine(id: number, input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput>;
  /** Sends a draft routine of the signed-in creator to the review queue. */
  submitForReview(id: number): Promise<ResubmitRoutineOutput>;
}

/** Raw shape returned by the pending-review endpoint. */
interface RawRoutineSummary {
  id_routine: number | string;
  /** Sent once backend issue #241 is done; until then the routine shows "Rutina #id". */
  name?: string | null;
  id_workout_program: number | string;
  id_trainer_creator: number | string;
  creation_date: string;
  status: string;
}

interface RawAuthorizedProgram {
  id_workout_program: number | string;
  name: string;
  /** Not sent yet; requested from the backend so the generator lists only its programs. */
  can_generate?: boolean;
}

/** Raw shape returned by the get-routine endpoint. */
interface RawRoutine {
  id_routine: number | string;
  /** Sent once backend issue #241 is done; until then the routine shows "Rutina #id". */
  name?: string | null;
  id_workout_program: number | string;
  id_trainer_creator: number | string;
  creation_date: string;
  status: string;
  parameters: {
    total_exercises: number;
    intensity_level: string;
    cardio_ratio: string;
    strength_ratio: string;
    flexibility_ratio: string;
    covered_muscle_group_ids: Array<number | string>;
  };
  composition: Array<{
    id_exercise: number | string;
    execution_order: number;
    sets: number;
    repetitions: number;
    rest_seconds: number;
  }>;
  structure: Record<string, unknown>;
  /** Routine this one replaces or adjusts (RF-27); null for an original routine. */
  id_routine_origin?: number | string | null;
  /** Routine that replaced this one, if any. */
  id_successor_routine?: number | string | null;
}

/** Raw shape returned by the review endpoint. */
interface RawReviewOutput {
  id_validation: number;
  id_routine: number;
  id_room_chief: number;
  decision: string;
  validation_date: string;
  observations?: string | null;
  routine_status?: string | null;
}

/** Raw shape returned by the replacement endpoint. */
interface RawReplaceOutput {
  id_replaced_routine: number;
  replaced_status: string;
  id_successor_routine: number;
  /** Sent once backend issue #241 is done. */
  successor_name?: string | null;
  id_routine_origin: number;
  id_workout_program: number;
  id_trainer_creator: number;
  successor_status: string;
  creation_date: string;
}

/** Raw shape returned by the validations-history endpoint. */
interface RawValidation {
  id_validation: number;
  id_routine: number;
  id_room_chief: number;
  decision: string;
  validation_date: string;
  observations?: string | null;
}

function mapStatus(
  value: string,
): 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'REPLACED' {
  switch (value) {
    case 'DRAFT':
      return 'DRAFT';
    case 'PENDING_REVIEW':
      return 'PENDING_REVIEW';
    case 'APPROVED':
      return 'APPROVED';
    case 'REJECTED':
      return 'REJECTED';
    case 'REPLACED':
      return 'REPLACED';
    default:
      return 'DRAFT';
  }
}

function mapDecision(value: string): 'APPROVED' | 'REJECTED' {
  return value === 'REJECTED' ? 'REJECTED' : 'APPROVED';
}

function mapIdentifier(value: unknown, field: string): number {
  const identifier =
    typeof value === 'number' || typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(identifier) || identifier <= 0) {
    throw new Error(`La respuesta de rutinas contiene un identificador inválido: ${field}.`);
  }
  return identifier;
}

function mapSummary(raw: RawRoutineSummary): RoutineSummary {
  const id = mapIdentifier(raw.id_routine, 'id_routine');
  return {
    id,
    name: routineName(raw.name, id),
    idWorkoutProgram: mapIdentifier(raw.id_workout_program, 'id_workout_program'),
    idTrainerCreator: mapIdentifier(raw.id_trainer_creator, 'id_trainer_creator'),
    creationDate: raw.creation_date,
    status: mapStatus(raw.status),
  };
}

function mapBlock(raw: Record<string, unknown>): RoutineStructureBlock {
  const rawType = String(raw.block_type ?? raw.type ?? '').toUpperCase();
  const block: RoutineStructureBlock = {
    type: rawType === 'WARMUP' ? 'WARM_UP' : rawType,
    order: Number(raw.order ?? 0),
  };
  const exerciseId = raw.exerciseId ?? raw.id_exercise;
  const repetitions = raw.repetitions ?? raw.reps;
  const restSeconds = raw.restSeconds ?? raw.rest_seconds ?? raw.restSec;
  const durationSeconds = raw.durationSeconds ?? raw.duration_seconds ?? raw.durationSec;
  const durationMinutes = raw.durationMin ?? raw.duration_min;
  const restBetweenRounds = raw.restBetweenRoundsSec ?? raw.rest_between_rounds_sec;
  if (typeof raw.notes === 'string') block.notes = raw.notes;
  if (exerciseId !== undefined) block.exerciseId = mapIdentifier(exerciseId, 'id_exercise');
  if (raw.sets !== undefined) block.sets = Number(raw.sets);
  if (repetitions !== undefined) block.reps = Number(repetitions);
  if (restSeconds !== undefined) block.restSec = Number(restSeconds);
  if (durationMinutes !== undefined) block.durationMin = Number(durationMinutes);
  if (durationSeconds !== undefined) block.durationSec = Number(durationSeconds);
  if (raw.rounds !== undefined) block.rounds = Number(raw.rounds);
  if (restBetweenRounds !== undefined) {
    block.restBetweenRoundsSec = Number(restBetweenRounds);
  }
  const children = raw.children ?? raw.blocks;
  if (Array.isArray(children)) {
    block.blocks = children.map((child) => mapBlock(child as Record<string, unknown>));
  }
  return block;
}

function mapRoutine(raw: RawRoutine): Routine {
  const structureRaw = raw.structure as {
    blocks?: Array<Record<string, unknown>>;
  };
  const id = mapIdentifier(raw.id_routine, 'id_routine');
  return {
    id,
    name: routineName(raw.name, id),
    idWorkoutProgram: mapIdentifier(raw.id_workout_program, 'id_workout_program'),
    idTrainerCreator: mapIdentifier(raw.id_trainer_creator, 'id_trainer_creator'),
    creationDate: raw.creation_date,
    status: mapStatus(raw.status),
    parameters: {
      totalExercises: raw.parameters.total_exercises,
      intensityLevel: raw.parameters.intensity_level,
      strengthRatio: Number(raw.parameters.strength_ratio),
      cardioRatio: Number(raw.parameters.cardio_ratio),
      flexibilityRatio: Number(raw.parameters.flexibility_ratio),
      coveredMuscleGroupIds: raw.parameters.covered_muscle_group_ids.map((id) =>
        mapIdentifier(id, 'covered_muscle_group_ids'),
      ),
    },
    composition: raw.composition.map((entry) => ({
      idExercise: mapIdentifier(entry.id_exercise, 'id_exercise'),
      executionOrder: entry.execution_order,
      sets: entry.sets,
      repetitions: entry.repetitions,
      restSeconds: entry.rest_seconds,
    })),
    structure: {
      blocks: (structureRaw.blocks ?? []).map(mapBlock),
    },
    ...(raw.id_routine_origin != null
      ? { idRoutineOrigin: mapIdentifier(raw.id_routine_origin, 'id_routine_origin') }
      : {}),
    ...(raw.id_successor_routine != null
      ? { idSuccessorRoutine: mapIdentifier(raw.id_successor_routine, 'id_successor_routine') }
      : {}),
  };
}

/**
 * Converts whole percentages to the fractions of `exercise_type_proportions`.
 *
 * @remarks
 * The fractions travel as strings ("0.35") so the backend's `Decimal` gets
 * the exact value without a binary float in between: it rejects proportions
 * whose sum is not exactly 1.
 */
function toFractions(proportions: Record<RoutineExerciseType, number>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(proportions).map(([type, percentage]) => [type, (percentage / 100).toFixed(2)]),
  );
}

function mapReviewOutput(raw: RawReviewOutput): ReviewRoutineOutput {
  const result: ReviewRoutineOutput = {
    idValidation: raw.id_validation,
    idRoutine: raw.id_routine,
    idReviewer: raw.id_room_chief,
    decision: mapDecision(raw.decision),
    validationDate: raw.validation_date,
  };
  if (raw.observations !== undefined && raw.observations !== null) {
    result.observations = raw.observations;
  }
  if (raw.routine_status !== undefined && raw.routine_status !== null) {
    result.routineStatus = mapStatus(raw.routine_status);
  }
  return result;
}

function mapReplaceOutput(raw: RawReplaceOutput): ReplaceRoutineOutput {
  return {
    idReplacedRoutine: raw.id_replaced_routine,
    replacedStatus: mapStatus(raw.replaced_status),
    idSuccessorRoutine: raw.id_successor_routine,
    successorName: routineName(raw.successor_name, raw.id_successor_routine),
    idRoutineOrigin: raw.id_routine_origin,
    idWorkoutProgram: raw.id_workout_program,
    idTrainerCreator: raw.id_trainer_creator,
    successorStatus: mapStatus(raw.successor_status),
    creationDate: raw.creation_date,
  };
}

function mapValidation(raw: RawValidation): RoutineValidation {
  const result: RoutineValidation = {
    id: raw.id_validation,
    idRoutine: raw.id_routine,
    idReviewer: raw.id_room_chief,
    decision: mapDecision(raw.decision),
    validationDate: raw.validation_date,
  };
  if (raw.observations !== undefined && raw.observations !== null) {
    result.observations = raw.observations;
  }
  return result;
}

/** Real HTTP implementation backed by the FastAPI endpoints of E6-03 and E7-03. */
export const routineApi: RoutineApi = {
  /** Retrieves programs authorized for the authenticated trainer. */
  async listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]> {
    const records = await httpClient.get<RawAuthorizedProgram[]>('/training-programs/authorized');
    return records.map((record) => ({
      id: mapIdentifier(record.id_workout_program, 'id_workout_program'),
      name: record.name,
      ...(typeof record.can_generate === 'boolean' ? { canGenerate: record.can_generate } : {}),
    }));
  },

  /** Retrieves routines associated with the selected training program. */
  async listByProgram(programId: number): Promise<RoutineSummary[]> {
    const records = await httpClient.get<RawRoutineSummary[]>(
      `/training-programs/${encodeURIComponent(String(programId))}/routines`,
    );
    return records.map(mapSummary);
  },

  /** Retrieves routines pending review for the authorised reviewer. */
  async listPending(): Promise<RoutineSummary[]> {
    const records = await httpClient.get<RawRoutineSummary[]>(
      `${ROUTINES_ENDPOINT}/pending-review`,
    );
    return records.map(mapSummary);
  },

  /** Retrieves all routines created by the authenticated trainer. */
  async listByCreator(): Promise<RoutineSummary[]> {
    const records = await httpClient.get<RawRoutineSummary[]>(`${ROUTINES_ENDPOINT}?creator=me`);
    return records.map(mapSummary);
  },

  /** Retrieves a complete routine by its identifier. */
  async getRoutine(id: number): Promise<Routine> {
    return httpClient.get<RawRoutine>(`${ROUTINES_ENDPOINT}/${id}`).then(mapRoutine);
  },

  /** Retrieves the authenticated client's active assigned routine. */
  async getActiveRoutineForClient(clientId: string): Promise<Routine> {
    const raw = await httpClient.get<RawRoutine>(
      `/assignments/clients/${encodeURIComponent(clientId)}/active-routine`,
    );
    return mapRoutine(raw);
  },

  /** Generates a routine; the backend answers with the same shape as `getRoutine`. */
  async generateRoutine(input: GenerateRoutineInput): Promise<Routine> {
    // No trailing slash: the FastAPI route is `/routines`, and `/routines/` answers a 307 redirect.
    const raw = await httpClient.post<RawRoutine>(ROUTINES_ENDPOINT, {
      name: input.name,
      id_workout_program: input.programId,
      total_exercises: input.totalExercises,
      target_intensity: input.targetIntensity,
      exercise_type_proportions: toFractions(input.proportions),
    });
    return mapRoutine(raw);
  },

  /** Registers an approval or rejection decision for a routine. */
  async reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput> {
    const raw = await httpClient.post<RawReviewOutput>(`${ROUTINES_ENDPOINT}/${id}/review`, {
      decision: input.decision,
      ...(input.observations !== undefined ? { observations: input.observations } : {}),
      ...(input.validationDate !== undefined ? { validation_date: input.validationDate } : {}),
    });
    return mapReviewOutput(raw);
  },

  /** Requests a successor routine for a reviewed routine. */
  async replaceRoutine(id: number, input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput> {
    const raw = await httpClient.post<RawReplaceOutput>(`${ROUTINES_ENDPOINT}/${id}/replacement`, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      strategy_name: input.strategyName,
      total_exercises: input.totalExercises,
      target_intensity: input.targetIntensity,
      exercise_type_proportions: toFractions(input.exerciseTypeProportions),
      ...(input.requestDate !== undefined ? { request_date: input.requestDate } : {}),
    });
    return mapReplaceOutput(raw);
  },

  /** Retrieves the validation history of a routine. */
  async listValidations(id: number): Promise<RoutineValidation[]> {
    const records = await httpClient.get<RawValidation[]>(`${ROUTINES_ENDPOINT}/${id}/validations`);
    return records.map(mapValidation);
  },

  /** Resubmits a rejected routine for a new review cycle. */
  async resubmitRoutine(id: number, input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput> {
    const raw = await httpClient.post<{ id_routine: number | string; status: string }>(
      `${ROUTINES_ENDPOINT}/${id}/resubmit`,
      {
        ...(input.observations !== undefined ? { observations: input.observations } : {}),
      },
    );
    return {
      idRoutine: mapIdentifier(raw.id_routine, 'id_routine'),
      status: mapStatus(raw.status),
    };
  },

  /** Sends a draft routine to review with `POST /routines/{id}/submit-for-review`. */
  async submitForReview(id: number): Promise<ResubmitRoutineOutput> {
    const raw = await httpClient.post<{ id_routine: number | string; status: string }>(
      `${ROUTINES_ENDPOINT}/${id}/submit-for-review`,
    );
    return {
      idRoutine: mapIdentifier(raw.id_routine, 'id_routine'),
      status: mapStatus(raw.status),
    };
  },
};
