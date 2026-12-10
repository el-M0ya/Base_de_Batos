import type {
  Rep01Result,
  Rep02Result,
  Rep03Result,
  ReportsApi,
  Rep01Filters,
  Rep02Filters,
  Rep03Filters,
} from './types';

interface MockRep01Row extends Rep01Result {
  programId: number;
}

interface MockRep02Row extends Rep02Result {
  programId: number;
  usageDate: string;
}

type MockRep03Row = Rep03Result;

const rep01Rows: readonly MockRep01Row[] = [
  {
    programId: 11,
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-11-25',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 30,
    strengthRatio: 50,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [1, 2, 3],
  },
  {
    programId: 11,
    idRoutine: 1007,
    status: 'APPROVED',
    idTrainerCreator: 3,
    trainerName: 'Ana Lorente',
    creationDate: '2026-11-29',
    totalExercises: 10,
    intensityLevel: 'HIGH',
    cardioRatio: 20,
    strengthRatio: 65,
    flexibilityRatio: 15,
    coveredMuscleGroupIds: [2, 4],
  },
  {
    programId: 10,
    idRoutine: 1010,
    status: 'PENDING_REVIEW',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-12-01',
    totalExercises: 6,
    intensityLevel: 'LOW',
    cardioRatio: 15,
    strengthRatio: 20,
    flexibilityRatio: 65,
    coveredMuscleGroupIds: [5, 6],
  },
];

const rep02Rows: readonly MockRep02Row[] = [
  {
    programId: 11,
    usageDate: '2026-11-25',
    idExercise: 31,
    exerciseName: 'Sentadilla',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 4,
  },
  {
    programId: 11,
    usageDate: '2026-11-29',
    idExercise: 18,
    exerciseName: 'Press de banca',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 3,
  },
  {
    programId: 11,
    usageDate: '2026-12-15',
    idExercise: 27,
    exerciseName: 'Jalón al pecho',
    routineIntensity: 'LOW',
    idMuscleGroup: 3,
    muscleGroupName: 'Espalda',
    usageCount: 2,
  },
  {
    programId: 10,
    usageDate: '2026-12-01',
    idExercise: 42,
    exerciseName: 'Estiramiento de cadera',
    routineIntensity: 'LOW',
    idMuscleGroup: 5,
    muscleGroupName: 'Caderas',
    usageCount: 5,
  },
];

const rep03Rows: readonly MockRep03Row[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    idReviewer: 7,
    reviewerName: 'Marcos García',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: null,
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    idReviewer: 7,
    reviewerName: 'Marcos García',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
  {
    idValidation: 503,
    idRoutine: 1010,
    idReviewer: 8,
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-03',
    decision: 'APPROVED',
    observations: 'Aprobada para el programa',
  },
];

function inInclusiveDateRange(
  date: string,
  startDate: string | undefined,
  endDate: string | undefined,
): boolean {
  return (
    (startDate === undefined || date >= startDate) && (endDate === undefined || date <= endDate)
  );
}

function resolve<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

/** Deterministic in-memory implementation of the reports API. */
export const reportsApiMock: ReportsApi = {
  /** Lists routines generated for the selected workout program. */
  getRep01(filters: Rep01Filters): Promise<Rep01Result[]> {
    const programId = Number(filters.idWorkoutProgram);
    const rows = rep01Rows
      .filter(
        (row) =>
          row.programId === programId &&
          inInclusiveDateRange(row.creationDate, filters.startDate, filters.endDate),
      )
      .map(({ programId: _programId, ...row }) => row);
    return resolve(rows);
  },

  /** Lists exercise usage for the selected workout program. */
  getRep02(filters: Rep02Filters): Promise<Rep02Result[]> {
    const programId = Number(filters.idWorkoutProgram);
    const rows = rep02Rows
      .filter(
        (row) =>
          row.programId === programId &&
          inInclusiveDateRange(row.usageDate, filters.startDate, filters.endDate),
      )
      .map(({ programId: _programId, usageDate: _usageDate, ...row }) => row);
    return resolve(rows);
  },

  /** Lists validations performed by the selected reviewer. */
  getRep03(filters: Rep03Filters): Promise<Rep03Result[]> {
    const reviewerId = Number(filters.idReviewer);
    const rows = rep03Rows.filter(
      (row) =>
        row.idReviewer === reviewerId &&
        inInclusiveDateRange(row.validationDate, filters.startDate, filters.endDate),
    );
    return resolve(rows);
  },
};
