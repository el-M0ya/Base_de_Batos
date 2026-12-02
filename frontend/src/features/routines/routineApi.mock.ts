import { ApiError } from '../../shared/api/apiError';
import type { AuthorizedRoutineProgram, EntityId, RoutineApi, RoutineDetail } from './types';

const authorizedPrograms: AuthorizedRoutineProgram[] = [
  { id: '12', name: 'Fuerza' },
  { id: '20', name: 'Movilidad' },
];

const records: RoutineDetail[] = [
  {
    routineId: '41',
    trainingProgramId: '12',
    trainerCreatorId: '7',
    creationDate: '2026-03-01',
    status: 'APPROVED',
    parameters: {
      totalExercises: 1,
      intensityLevel: 'HIGH',
      cardioRatio: '25.50',
      strengthRatio: '74.50',
      flexibilityRatio: '0',
      coveredMuscleGroupIds: ['3'],
    },
    composition: [
      {
        exerciseId: '99',
        executionOrder: 1,
        sets: 3,
        repetitions: 8,
        restSeconds: 45,
      },
    ],
    structure: {
      blocks: [
        {
          blockType: 'WARM_UP',
          order: 1,
          children: [
            {
              blockType: 'EXERCISE',
              order: 1,
              exerciseId: '99',
              children: [],
            },
          ],
        },
        {
          blockType: 'SET',
          order: 2,
          exerciseId: '99',
          sets: 3,
          repetitions: 8,
          restSeconds: 45,
          children: [
            {
              blockType: 'REST',
              order: 1,
              durationSeconds: 45,
              children: [],
            },
          ],
        },
      ],
    },
  },
  {
    routineId: '52',
    trainingProgramId: '20',
    trainerCreatorId: '8',
    creationDate: '2026-03-02',
    status: 'PENDING_REVIEW',
    parameters: {
      totalExercises: 1,
      intensityLevel: 'MEDIUM',
      cardioRatio: '0',
      strengthRatio: '100',
      flexibilityRatio: '0',
      coveredMuscleGroupIds: ['5'],
    },
    composition: [
      {
        exerciseId: '105',
        executionOrder: 1,
        sets: 2,
        repetitions: 10,
        restSeconds: 30,
      },
    ],
    structure: {
      blocks: [
        {
          blockType: 'CIRCUIT',
          order: 1,
          children: [
            {
              blockType: 'SET',
              order: 1,
              exerciseId: '105',
              sets: 2,
              repetitions: 10,
              children: [],
            },
          ],
        },
      ],
    },
  },
];

function clone<T>(value: T): T {
  return structuredClone(value);
}

function toSummary(record: RoutineDetail) {
  return {
    routineId: record.routineId,
    trainingProgramId: record.trainingProgramId,
    trainerCreatorId: record.trainerCreatorId,
    creationDate: record.creationDate,
    status: record.status,
  };
}

/** In-memory implementation of the routine data contract. */
export const routineApiMock: RoutineApi = {
  /** Returns demo program options through the same contract as the real API. */
  async listAuthorizedPrograms() {
    return clone(authorizedPrograms);
  },

  /** Lists demo routines associated with the selected program identifier. */
  async listByProgram(programId: EntityId) {
    return clone(
      records.filter((record) => record.trainingProgramId === String(programId)).map(toSummary),
    );
  },

  /** Returns a demo routine detail or the same not-found error shape as the API. */
  async getById(routineId: EntityId) {
    const record = records.find((item) => item.routineId === String(routineId));
    if (record === undefined) {
      throw new ApiError(404, 'La rutina no existe.', 'ROUTINE_NOT_FOUND');
    }
    return clone(record);
  },
};
