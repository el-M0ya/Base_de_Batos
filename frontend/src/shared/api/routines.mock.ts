import { ApiError } from './apiError';
import type {
  ReplaceRoutineInput,
  ReplaceRoutineOutput,
  ResubmitRoutineInput,
  ResubmitRoutineOutput,
  ReviewRoutineInput,
  ReviewRoutineOutput,
  AuthorizedRoutineProgram,
  Routine,
  RoutineSummary,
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

/** Deterministic demo routines used when no backend is available. */
const pendingSummaries: RoutineSummary[] = [
  {
    id: 1001,
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-25',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1002,
    idWorkoutProgram: 2,
    idTrainerCreator: 11,
    creationDate: '2026-11-24',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1003,
    idWorkoutProgram: 1,
    idTrainerCreator: 12,
    creationDate: '2026-11-23',
    status: 'PENDING_REVIEW',
  },
];

/** Full routine detail for id 1001 (mirrors the STITCH jefe-de-sala panel). */
const routine1001: Routine = {
  id: 1001,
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
    { idExercise: 1, executionOrder: 1, sets: 4, repetitions: 6, restSeconds: 120 },
    { idExercise: 2, executionOrder: 2, sets: 4, repetitions: 8, restSeconds: 120 },
    { idExercise: 3, executionOrder: 3, sets: 3, repetitions: 12, restSeconds: 90 },
    { idExercise: 4, executionOrder: 4, sets: 3, repetitions: 10, restSeconds: 90 },
    { idExercise: 5, executionOrder: 5, sets: 3, repetitions: 15, restSeconds: 60 },
    { idExercise: 6, executionOrder: 6, sets: 2, repetitions: 12, restSeconds: 60 },
    { idExercise: 7, executionOrder: 7, sets: 3, repetitions: 10, restSeconds: 60 },
    { idExercise: 8, executionOrder: 8, sets: 2, repetitions: 15, restSeconds: 45 },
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
          { type: 'set', order: 1, exerciseId: 1, sets: 4, reps: 6, restSec: 120 },
          { type: 'set', order: 2, exerciseId: 2, sets: 4, reps: 8, restSec: 120 },
        ],
      },
      {
        type: 'circuit',
        order: 3,
        rounds: 3,
        restBetweenRoundsSec: 60,
        blocks: [
          { type: 'set', order: 1, exerciseId: 3, sets: 3, reps: 12, restSec: 90 },
          { type: 'set', order: 2, exerciseId: 4, sets: 3, reps: 10, restSec: 90 },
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
    { idExercise: 5, executionOrder: 1, sets: 3, repetitions: 10, restSeconds: 90 },
    { idExercise: 6, executionOrder: 2, sets: 3, repetitions: 12, restSeconds: 60 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 5 },
      { type: 'circuit', order: 2, rounds: 2, blocks: [] },
    ],
  },
};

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

const authorizedPrograms: AuthorizedRoutineProgram[] = [
  { id: 1, name: 'Fuerza' },
  { id: 2, name: 'Movilidad' },
];

/** Mutable replacement counter so the mock behaves statefully. */
let replacementCounter = 0;

/** In-memory implementation used for local development and tests. */
export const routineApiMock: {
  listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]>;
  listByProgram(programId: number): Promise<RoutineSummary[]>;
  listPending(): Promise<RoutineSummary[]>;
  getRoutine(id: number): Promise<Routine>;
  reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput>;
  replaceRoutine(id: number, input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput>;
  listValidations(id: number): Promise<RoutineValidation[]>;
  resubmitRoutine(id: number, input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput>;
} = {
  /** Returns the programs authorized for the demo trainer. */
  async listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]> {
    return resolve(authorizedPrograms);
  },

  /** Returns demo routines associated with the selected program. */
  async listByProgram(programId: number): Promise<RoutineSummary[]> {
    return resolve(
      [routine1001, routine1004]
        .filter((routine) => routine.idWorkoutProgram === programId)
        .map((routine) => ({
          id: routine.id,
          idWorkoutProgram: routine.idWorkoutProgram,
          idTrainerCreator: routine.idTrainerCreator,
          creationDate: routine.creationDate,
          status: routine.status,
        })),
    );
  },

  /** Returns the deterministic pending-review list. */
  async listPending(): Promise<RoutineSummary[]> {
    return resolve(pendingSummaries);
  },

  /** Returns the demo routine detail for known ids, 404 otherwise. */
  async getRoutine(id: number): Promise<Routine> {
    if (id === 1001) return resolve(routine1001);
    if (id === 1004) return resolve(routine1004);
    throw new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND');
  },

  /** Records a demo review decision; rejection requires observations. */
  async reviewRoutine(id: number, input: ReviewRoutineInput): Promise<ReviewRoutineOutput> {
    if (id !== 1001) {
      throw new ApiError(
        404,
        'La rutina no existe o no está pendiente de revisión.',
        'ROUTINE_NOT_FOUND',
      );
    }
    if (
      input.decision === 'REJECTED' &&
      (!input.observations || input.observations.trim() === '')
    ) {
      throw new ApiError(
        422,
        'Las observaciones son obligatorias para rechazar una rutina.',
        'OBSERVATIONS_REQUIRED',
      );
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
  async replaceRoutine(id: number, _input: ReplaceRoutineInput): Promise<ReplaceRoutineOutput> {
    if (id !== 1001) {
      throw new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND');
    }
    replacementCounter += 1;
    const successorId = 2000 + replacementCounter;
    return {
      idReplacedRoutine: id,
      replacedStatus: 'REPLACED',
      idSuccessorRoutine: successorId,
      idRoutineOrigin: id,
      idWorkoutProgram: 1,
      idTrainerCreator: 10,
      successorStatus: 'PENDING_REVIEW',
      creationDate: today(),
    };
  },

  /** Returns the demo validation history for routine 1001. */
  async listValidations(id: number): Promise<RoutineValidation[]> {
    if (id === 1001) return resolve(validations1001);
    if (id === 1004) return resolve(validations1004);
    throw new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND');
  },

  /** Resubmits a rejected routine for a new review cycle. */
  async resubmitRoutine(id: number, _input: ResubmitRoutineInput): Promise<ResubmitRoutineOutput> {
    if (id !== 1004) {
      throw new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND');
    }
    return {
      idRoutine: id,
      status: 'PENDING_REVIEW',
    };
  },
};
