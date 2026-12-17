import { ApiError } from './apiError';
import {
  DEMO_EXERCISES,
  DEMO_PROGRAM_MUSCLE_GROUPS,
  type DemoExercise,
} from './routineCatalog.mock';
import type {
  ReplaceRoutineInput,
  ReplaceRoutineOutput,
  ResubmitRoutineInput,
  ResubmitRoutineOutput,
  ReviewRoutineInput,
  ReviewRoutineOutput,
  AuthorizedRoutineProgram,
  GenerateRoutineInput,
  Routine,
  RoutineExerciseType,
  RoutineStatus,
  RoutineSummary,
  RoutineTargetIntensity,
  RoutineValidation,
} from '../types/routine';

/** Resolves a copied value asynchronously to mimic a network request. */
function resolve<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

/** Today's date in ISO short form (YYYY-MM-DD), never undefined. */
function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Trainer who plays "me" in the demo (creator of "Mis rutinas"). */
const DEMO_CREATOR_ID = 10;

/**
 * Every demo routine, newest first. The program, pending and creator lists
 * are all filtered from here, so they never disagree with each other.
 */
const demoSummaries: RoutineSummary[] = [
  {
    id: 1001,
    name: 'Fuerza tren superior',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-25',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1002,
    name: 'Movilidad de cadera',
    idWorkoutProgram: 2,
    idTrainerCreator: 11,
    creationDate: '2026-11-24',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1003,
    name: 'Fuerza tren inferior',
    idWorkoutProgram: 1,
    idTrainerCreator: 12,
    creationDate: '2026-11-23',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1004,
    name: 'Movilidad y control articular',
    idWorkoutProgram: 2,
    idTrainerCreator: 10,
    creationDate: '2026-11-20',
    status: 'REJECTED',
  },
  {
    id: 1005,
    name: 'Fuerza básica · semana 1',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-15',
    status: 'APPROVED',
  },
  {
    id: 1006,
    name: 'Resistencia general',
    idWorkoutProgram: 3,
    idTrainerCreator: 10,
    creationDate: '2026-11-10',
    status: 'DRAFT',
  },
  {
    id: 1007,
    name: 'Fuerza máxima · fase 1',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-05',
    status: 'REPLACED',
  },
];

/** Full routine detail for id 1001 (mirrors the STITCH jefe-de-sala panel). */
const routine1001: Routine = {
  id: 1001,
  name: 'Fuerza tren superior',
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
  parameters: {
    totalExercises: 8,
    intensityLevel: 'ALTO',
    strengthRatio: 60,
    cardioRatio: 20,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [1, 2, 3, 4],
  },
  composition: [
    { idExercise: 101, executionOrder: 1, sets: 4, repetitions: 6, restSeconds: 120 },
    { idExercise: 103, executionOrder: 2, sets: 4, repetitions: 8, restSeconds: 120 },
    { idExercise: 105, executionOrder: 3, sets: 3, repetitions: 12, restSeconds: 90 },
    { idExercise: 102, executionOrder: 4, sets: 3, repetitions: 10, restSeconds: 90 },
    { idExercise: 106, executionOrder: 5, sets: 3, repetitions: 15, restSeconds: 60 },
    { idExercise: 107, executionOrder: 6, sets: 2, repetitions: 12, restSeconds: 60 },
    { idExercise: 110, executionOrder: 7, sets: 3, repetitions: 10, restSeconds: 60 },
    { idExercise: 111, executionOrder: 8, sets: 2, repetitions: 15, restSeconds: 45 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 8 },
      {
        type: 'circuit',
        order: 2,
        rounds: 3,
        restBetweenRoundsSec: 60,
        blocks: [
          { type: 'set', order: 1, exerciseId: 101, sets: 4, reps: 6, restSec: 120 },
          { type: 'set', order: 2, exerciseId: 103, sets: 4, reps: 8, restSec: 120 },
        ],
      },
      {
        type: 'circuit',
        order: 3,
        rounds: 3,
        restBetweenRoundsSec: 60,
        blocks: [
          { type: 'set', order: 1, exerciseId: 105, sets: 3, reps: 12, restSec: 90 },
          { type: 'set', order: 2, exerciseId: 102, sets: 3, reps: 10, restSec: 90 },
        ],
      },
      { type: 'rest', order: 4, durationSec: 120 },
    ],
  },
};

const validations1001: RoutineValidation[] = [
  {
    id: 5001,
    idRoutine: 1001,
    idReviewer: 20,
    decision: 'REJECTED',
    validationDate: '2026-11-26',
    observations: 'El descanso en press banca debe aumentarse a 120s.',
  },
];

/** Demo routine rejected by the reviewer, used to test resubmission by the creator. */
const routine1004: Routine = {
  id: 1004,
  name: 'Movilidad y control articular',
  idWorkoutProgram: 2,
  idTrainerCreator: 10,
  creationDate: '2026-11-20',
  status: 'REJECTED',
  parameters: {
    totalExercises: 6,
    intensityLevel: 'MEDIO',
    strengthRatio: 50,
    cardioRatio: 30,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [2, 3],
  },
  composition: [
    { idExercise: 105, executionOrder: 1, sets: 3, repetitions: 10, restSeconds: 90 },
    { idExercise: 112, executionOrder: 2, sets: 3, repetitions: 12, restSeconds: 60 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 5 },
      { type: 'circuit', order: 2, rounds: 2, blocks: [] },
    ],
  },
};

/** The only demo client with an active assigned routine. */
const DEMO_ACTIVE_CLIENT_ID = 'user-client@forjafit.demo';

/** Complete routine returned only to the client above in the static demo. */
const activeClientRoutine: Routine = {
  id: 1001,
  name: 'Fuerza tren superior',
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-06-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 2,
    intensityLevel: 'HIGH',
    strengthRatio: 100,
    cardioRatio: 0,
    flexibilityRatio: 0,
    coveredMuscleGroupIds: [1, 2],
  },
  composition: [
    { idExercise: 101, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 60 },
    { idExercise: 103, executionOrder: 2, sets: 3, repetitions: 10, restSeconds: 60 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 6 },
      {
        type: 'circuit',
        order: 2,
        rounds: 3,
        restBetweenRoundsSec: 75,
        blocks: [
          { type: 'set', order: 1, exerciseId: 101, sets: 3, reps: 8, restSec: 60 },
          { type: 'set', order: 2, exerciseId: 103, sets: 3, reps: 10, restSec: 60 },
        ],
      },
    ],
  },
};

/** Short detail for the demo routines that have no hand-written one. */
function minimalRoutine(summary: RoutineSummary): Routine {
  return {
    ...summary,
    parameters: {
      totalExercises: 6,
      intensityLevel: 'MEDIUM',
      strengthRatio: 50,
      cardioRatio: 30,
      flexibilityRatio: 20,
      coveredMuscleGroupIds: [1, 2],
    },
    composition: [
      { idExercise: 101, executionOrder: 1, sets: 3, repetitions: 10, restSeconds: 60 },
      { idExercise: 103, executionOrder: 2, sets: 3, repetitions: 12, restSeconds: 60 },
    ],
    structure: {
      blocks: [
        { type: 'warmup', order: 1, durationMin: 5 },
        {
          type: 'circuit',
          order: 2,
          rounds: 3,
          restBetweenRoundsSec: 60,
          blocks: [
            { type: 'set', order: 1, exerciseId: 101, sets: 3, reps: 10, restSec: 60 },
            { type: 'set', order: 2, exerciseId: 103, sets: 3, reps: 12, restSec: 60 },
          ],
        },
      ],
    },
  };
}

/** Demo routines with a hand-written detail; the rest use `minimalRoutine`. */
const detailedRoutines: Routine[] = [routine1001, routine1004];

/** Detail of a demo or generated routine, or `undefined` when the id is unknown. */
function findRoutine(id: number): Routine | undefined {
  const detailed = detailedRoutines.find((routine) => routine.id === id);
  if (detailed !== undefined) return withSubmission(detailed);
  const summary = demoSummaries.find((routine) => routine.id === id);
  if (summary !== undefined) return withSubmission(minimalRoutine(summary));
  const generated = generatedRoutines.get(id);
  return generated === undefined ? undefined : withSubmission(generated);
}

/** Ids of the draft or rejected routines sent to review during the demo. */
const submittedIds = new Set<number>();

/** The routine with the status it has after the demo's submissions. */
function withSubmission<T extends { id: number; status: RoutineStatus }>(routine: T): T {
  return submittedIds.has(routine.id) ? { ...routine, status: 'PENDING_REVIEW' } : routine;
}

/** Every demo summary with its current status. */
function currentSummaries(): RoutineSummary[] {
  return demoSummaries.map(withSubmission);
}

const validations1004: RoutineValidation[] = [
  {
    id: 5004,
    idRoutine: 1004,
    idReviewer: 20,
    decision: 'REJECTED',
    validationDate: '2026-11-22',
    observations: 'La intensidad de cardio es demasiado alta para este perfil.',
  },
];

/**
 * Programs of the demo trainer.
 *
 * @remarks
 * The mock already sends `canGenerate`, the flag requested from the backend:
 * "Movilidad" is validate-only, so the generation form does not offer it.
 */
const authorizedPrograms: AuthorizedRoutineProgram[] = [
  { id: 1, name: 'Fuerza', canGenerate: true },
  { id: 2, name: 'Movilidad', canGenerate: false },
  { id: 3, name: 'Acondicionamiento general', canGenerate: true },
];

/** Mutable replacement counter so the mock behaves statefully. */
let replacementCounter = 0;

/** Routines created by `generateRoutine`, so `getRoutine` finds them afterwards. */
const generatedRoutines = new Map<number, Routine>();

/** First id given to a generated routine. */
const FIRST_GENERATED_ID = 3001;

/** Prescription the balanced strategy gives every exercise. */
const DEFAULT_PRESCRIPTION = { sets: 3, repetitions: 10, restSeconds: 60 } as const;

/** Intensity names stored with the routine parameters (backend `RoutineIntensityLevel`). */
const STORED_INTENSITY: Readonly<Record<RoutineTargetIntensity, string>> = {
  bajo: 'LOW',
  medio: 'MEDIUM',
  alto: 'HIGH',
};

/**
 * Splits `total` exercises across types by the largest-remainder method.
 *
 * @remarks
 * Same rule as the backend's balanced strategy: each type gets the whole part
 * of its share, and the leftover slots go to the largest fractional parts
 * (ties to the type name that sorts last). Shares are kept in hundredths, as
 * integers, so ties are exact like the backend's `Decimal`.
 */
function distributeByLargestRemainder(
  total: number,
  proportions: Record<RoutineExerciseType, number>,
): Array<[RoutineExerciseType, number]> {
  const shares = (Object.entries(proportions) as Array<[RoutineExerciseType, number]>).map(
    ([type, percentage]) => ({ type, hundredths: total * percentage }),
  );
  const counts = new Map(
    shares.map(({ type, hundredths }) => [type, Math.floor(hundredths / 100)]),
  );
  const assigned = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const byRemainder = [...shares].sort(
    (a, b) => (b.hundredths % 100) - (a.hundredths % 100) || b.type.localeCompare(a.type),
  );
  for (const { type } of byRemainder.slice(0, total - assigned)) {
    counts.set(type, (counts.get(type) ?? 0) + 1);
  }
  return shares.map(({ type }) => [type, counts.get(type) ?? 0]);
}

/**
 * Picks the exercises of a routine like the backend's balanced strategy.
 *
 * @throws ApiError 422 naming the type without enough exercises (CA-06),
 * with the backend's own message.
 */
function pickExercises(input: GenerateRoutineInput, muscleGroupIds: number[]): DemoExercise[] {
  const candidates = DEMO_EXERCISES.filter((exercise) =>
    muscleGroupIds.includes(exercise.muscleGroupId),
  );
  return distributeByLargestRemainder(input.totalExercises, input.proportions).flatMap(
    ([type, needed]) => {
      const byType = candidates.filter((exercise) => exercise.type === type);
      if (byType.length < needed) {
        throw new ApiError(
          422,
          `Not enough ${type} exercises: ${needed} required by the proportions, ` +
            `${byType.length} available in the covered muscle groups.`,
          'INVALID_INPUT',
        );
      }
      const preferred = byType.filter((exercise) => exercise.intensity === input.targetIntensity);
      const fallback = byType.filter((exercise) => exercise.intensity !== input.targetIntensity);
      return [...preferred, ...fallback].slice(0, needed);
    },
  );
}

/**
 * Builds the routine the backend would return for a valid request.
 *
 * @throws ApiError with the backend's status and code for each rule it checks,
 * in the same order: parameters, program, authorization, coverage, catalog.
 */
function buildGeneratedRoutine(input: GenerateRoutineInput, id: number): Routine {
  const name = validRoutineName(input.name);
  const sum = Object.values(input.proportions).reduce((total, value) => total + value, 0);
  if (!Number.isInteger(input.totalExercises) || input.totalExercises < 1) {
    throw new ApiError(422, 'total_exercises must be greater than 0.', 'INVALID_INPUT');
  }
  if (sum !== 100) {
    throw new ApiError(422, 'exercise type proportions must sum to 1.', 'INVALID_INPUT');
  }
  const program = authorizedPrograms.find((candidate) => candidate.id === input.programId);
  const muscleGroups = DEMO_PROGRAM_MUSCLE_GROUPS[input.programId];
  if (program === undefined || muscleGroups === undefined) {
    throw new ApiError(404, 'workout program not found.', 'RESOURCE_NOT_FOUND');
  }
  if (program.canGenerate !== true) {
    throw new ApiError(
      403,
      'the trainer does not have an active generation authorization for this program.',
      'PERMISSION_DENIED',
    );
  }
  if (muscleGroups.length === 0) {
    throw new ApiError(
      409,
      'the workout program does not cover any muscle group.',
      'BUSINESS_RULE_VIOLATION',
    );
  }

  const muscleGroupIds = muscleGroups.map((group) => group.id);
  const exercises = pickExercises(input, muscleGroupIds);
  return {
    id,
    name,
    idWorkoutProgram: input.programId,
    idTrainerCreator: 10,
    creationDate: today(),
    status: 'DRAFT',
    parameters: {
      totalExercises: input.totalExercises,
      intensityLevel: STORED_INTENSITY[input.targetIntensity],
      strengthRatio: input.proportions.fuerza,
      cardioRatio: input.proportions.cardio,
      flexibilityRatio: input.proportions.flexibilidad,
      coveredMuscleGroupIds: muscleGroupIds,
    },
    composition: exercises.map((exercise, index) => ({
      idExercise: exercise.id,
      executionOrder: index + 1,
      ...DEFAULT_PRESCRIPTION,
    })),
    structure: {
      blocks: exercises.map((exercise, index) => ({
        type: 'SET',
        order: index + 1,
        exerciseId: exercise.id,
        sets: DEFAULT_PRESCRIPTION.sets,
        reps: DEFAULT_PRESCRIPTION.repetitions,
        restSec: DEFAULT_PRESCRIPTION.restSeconds,
      })),
    },
  };
}

/** Longest routine name the backend accepts (`routine.name VARCHAR(100)`, issue #241). */
const MAX_ROUTINE_NAME_LENGTH = 100;

/**
 * Trimmed routine name, checked like the backend does (issue #241).
 *
 * @throws ApiError 422 `INVALID_INPUT` when the name is blank or too long.
 */
function validRoutineName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '' || trimmed.length > MAX_ROUTINE_NAME_LENGTH) {
    throw new ApiError(422, 'name must have between 1 and 100 characters.', 'INVALID_INPUT');
  }
  return trimmed;
}

/** In-memory implementation used for local development and tests. */
export const routineApiMock: {
  listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]>;
  listByProgram(programId: number): Promise<RoutineSummary[]>;
  listPending(): Promise<RoutineSummary[]>;
  listByCreator(): Promise<RoutineSummary[]>;
  getRoutine(id: number): Promise<Routine>;
  getActiveRoutineForClient(clientId: string): Promise<Routine>;
  generateRoutine(input: GenerateRoutineInput): Promise<Routine>;
  reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput>;
  replaceRoutine(id: number, input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput>;
  listValidations(id: number): Promise<RoutineValidation[]>;
  resubmitRoutine(id: number, input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput>;
  submitForReview(id: number): Promise<ResubmitRoutineOutput>;
} = {
  /** Returns the programs authorized for the demo trainer. */
  async listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]> {
    return resolve(authorizedPrograms);
  },

  /** Returns demo routines associated with the selected program. */
  async listByProgram(programId: number): Promise<RoutineSummary[]> {
    return resolve(currentSummaries().filter((routine) => routine.idWorkoutProgram === programId));
  },

  /** Returns the demo routines waiting for a review. */
  async listPending(): Promise<RoutineSummary[]> {
    return resolve(currentSummaries().filter((routine) => routine.status === 'PENDING_REVIEW'));
  },

  /** Returns the routines created by the demo trainer. */
  async listByCreator(): Promise<RoutineSummary[]> {
    return resolve(
      currentSummaries().filter((routine) => routine.idTrainerCreator === DEMO_CREATOR_ID),
    );
  },

  /** Returns the detail of a demo or generated routine, 404 otherwise. */
  async getRoutine(id: number): Promise<Routine> {
    const routine = findRoutine(id);
    if (routine !== undefined) return resolve(routine);
    throw new ApiError(404, 'La rutina no existe.', 'RESOURCE_NOT_FOUND');
  },

  /** Returns the assigned routine only for the demo client that owns it. */
  async getActiveRoutineForClient(clientId: string): Promise<Routine> {
    if (clientId === DEMO_ACTIVE_CLIENT_ID) return resolve(activeClientRoutine);
    throw new ApiError(404, 'El cliente no tiene una rutina activa.', 'RESOURCE_NOT_FOUND');
  },

  /** Generates a demo routine with the backend's rules and keeps it for `getRoutine`. */
  async generateRoutine(input: GenerateRoutineInput): Promise<Routine> {
    const routine = buildGeneratedRoutine(input, FIRST_GENERATED_ID + generatedRoutines.size);
    generatedRoutines.set(routine.id, routine);
    return resolve(routine);
  },

  /** Records a demo review decision; rejection requires observations. */
  async reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput> {
    const routine = findRoutine(id);
    if (routine === undefined) {
      throw new ApiError(404, 'routine not found.', 'RESOURCE_NOT_FOUND');
    }
    if (routine.status !== 'PENDING_REVIEW') {
      throw new ApiError(422, 'the routine is not pending review.', 'INVALID_INPUT');
    }
    if (
      input.decision === 'REJECTED' &&
      (!input.observations || input.observations.trim() === '')
    ) {
      throw new ApiError(422, 'observations are required to reject a routine.', 'INVALID_INPUT');
    }
    return {
      idValidation: 6000 + (Date.now() % 1000),
      idRoutine: id,
      idReviewer: 20,
      decision: input.decision,
      validationDate: input.validationDate ?? today(),
      ...(input.observations !== undefined ? { observations: input.observations } : {}),
      routineStatus: input.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED',
    };
  },

  /** Requests a demo successor; marks the source as replaced. */
  async replaceRoutine(id: number, input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput> {
    const source = findRoutine(id);
    if (id !== 1001 || source === undefined) {
      throw new ApiError(404, 'La rutina no existe.', 'RESOURCE_NOT_FOUND');
    }
    // Without a new name the successor keeps the source's one, as the backend does.
    const successorName = input.name === undefined ? source.name : validRoutineName(input.name);
    replacementCounter += 1;
    const successorId = 2000 + replacementCounter;
    return {
      idReplacedRoutine: id,
      replacedStatus: 'REPLACED',
      idSuccessorRoutine: successorId,
      successorName,
      idRoutineOrigin: id,
      idWorkoutProgram: 1,
      idTrainerCreator: 10,
      successorStatus: 'PENDING_REVIEW',
      creationDate: today(),
    };
  },

  /** Returns a routine's review history: empty when nobody has reviewed it yet. */
  async listValidations(id: number): Promise<RoutineValidation[]> {
    if (id === 1001) return resolve(validations1001);
    if (id === 1004) return resolve(validations1004);
    if (findRoutine(id) !== undefined) return resolve([]);
    throw new ApiError(404, 'La rutina no existe.', 'RESOURCE_NOT_FOUND');
  },

  /** Resubmits a rejected routine for a new review cycle, with the backend's checks. */
  async resubmitRoutine(id: number, _input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput> {
    const routine = findRoutine(id);
    if (routine === undefined) {
      throw new ApiError(404, 'routine not found.', 'RESOURCE_NOT_FOUND');
    }
    if (routine.status !== 'REJECTED') {
      throw new ApiError(422, 'only rejected routines can be resubmitted.', 'INVALID_INPUT');
    }
    submittedIds.add(id);
    return resolve({ idRoutine: id, status: 'PENDING_REVIEW' });
  },

  /** Sends a demo draft to review, with the backend's checks and codes. */
  async submitForReview(id: number): Promise<ResubmitRoutineOutput> {
    const routine = findRoutine(id);
    if (routine === undefined) {
      throw new ApiError(404, 'routine not found.', 'RESOURCE_NOT_FOUND');
    }
    if (routine.status !== 'DRAFT') {
      throw new ApiError(422, 'only draft routines can be submitted for review.', 'INVALID_INPUT');
    }
    submittedIds.add(id);
    return resolve({ idRoutine: id, status: 'PENDING_REVIEW' });
  },
};

/** Forgets the routines generated so far; tests call it to start from a clean demo. */
export function resetRoutineApiMock(): void {
  generatedRoutines.clear();
  submittedIds.clear();
  replacementCounter = 0;
}
