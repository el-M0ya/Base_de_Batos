import type {
  AdjustmentCohortComparison,
  ExerciseAbandonmentReport,
  IntensityPerformanceCorrelation,
  ProgramDistributionRow,
  ReportsApi,
  RoutineOption,
  RoutinePerformanceRow,
  Rep01Result,
  Rep02Result,
  Rep03Result,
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
    programId: 1,
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-11-25',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 0.3,
    strengthRatio: 0.5,
    flexibilityRatio: 0.2,
    coveredMuscleGroupIds: [1, 2, 3],
    routineName: 'Fuerza tren superior',
  },
  {
    programId: 1,
    idRoutine: 1007,
    status: 'APPROVED',
    idTrainerCreator: 3,
    trainerName: 'Ana Lorente',
    creationDate: '2026-11-29',
    totalExercises: 10,
    intensityLevel: 'HIGH',
    cardioRatio: 0.2,
    strengthRatio: 0.65,
    flexibilityRatio: 0.15,
    coveredMuscleGroupIds: [2, 4],
    routineName: 'Acondicionamiento completo',
  },
];

const rep02Rows: readonly MockRep02Row[] = [
  {
    programId: 1,
    usageDate: '2026-11-25',
    idExercise: 31,
    exerciseName: 'Sentadilla',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 4,
  },
  {
    programId: 1,
    usageDate: '2026-11-29',
    idExercise: 18,
    exerciseName: 'Press de banca',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 3,
  },
];

const rep03Rows: readonly MockRep03Row[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    routineName: 'Fuerza tren superior',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: null,
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    routineName: 'Resistencia y cardio',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
  {
    idValidation: 503,
    idRoutine: 1004,
    routineName: 'Movilidad y control articular',
    idReviewer: 'user-trainer@forjafit.demo',
    reviewerName: 'Marcos García',
    validationDate: '2026-12-08',
    decision: 'APPROVED',
    observations: 'Buena progresión de cargas, mantener el volumen.',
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

/** Demo REP-04 rows: one row per client, or one row without client when nobody is assigned. */
const routinePerformanceRows: RoutinePerformanceRow[] = [
  {
    routineId: 1001,
    intensityLevel: 'HIGH',
    clientId: 4,
    clientName: 'Laura Pérez',
    exerciseIds: [1, 2, 3, 4, 5, 6, 7, 8],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
      'Extensión de tríceps',
      'Face pull',
    ],
    sessionCount: 20,
    completedSessionCount: 19,
    completionRate: 0.95,
  },
  {
    routineId: 1001,
    intensityLevel: 'HIGH',
    clientId: 5,
    clientName: 'Carlos Ruiz',
    exerciseIds: [1, 2, 3, 4, 5, 6, 7, 8],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
      'Extensión de tríceps',
      'Face pull',
    ],
    sessionCount: 15,
    completedSessionCount: 12,
    completionRate: 0.8,
  },
  {
    routineId: 1001,
    intensityLevel: 'HIGH',
    clientId: 7,
    clientName: 'Marta Gil',
    exerciseIds: [1, 2, 3, 4, 5, 6, 7, 8],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
      'Extensión de tríceps',
      'Face pull',
    ],
    sessionCount: 11,
    completedSessionCount: 5,
    completionRate: 0.455,
  },
  {
    routineId: 1001,
    intensityLevel: 'HIGH',
    clientId: 8,
    clientName: 'Pedro Sanz',
    exerciseIds: [1, 2, 3, 4, 5, 6, 7, 8],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
      'Extensión de tríceps',
      'Face pull',
    ],
    sessionCount: 0,
    completedSessionCount: 0,
    completionRate: null,
  },
  {
    routineId: 1001,
    intensityLevel: 'HIGH',
    clientId: 9,
    clientName: 'Elena Valdés',
    exerciseIds: [1, 2, 3, 4, 5, 6, 7, 8],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
      'Extensión de tríceps',
      'Face pull',
    ],
    sessionCount: 10,
    completedSessionCount: 2,
    completionRate: 0.2,
  },
  {
    routineId: 1002,
    intensityLevel: 'MEDIUM',
    clientId: null,
    clientName: null,
    exerciseIds: [1, 2, 3, 4, 5, 6],
    exerciseNames: [
      'Press de banca',
      'Remo con barra',
      'Press militar',
      'Dominadas',
      'Fondos en paralelas',
      'Curl de bíceps',
    ],
    sessionCount: 0,
    completedSessionCount: 0,
    completionRate: null,
  },
  {
    routineId: 1004,
    intensityLevel: 'LOW',
    clientId: 10,
    clientName: 'Jorge Martín',
    exerciseIds: [1, 2, 3, 4, 5, 6],
    exerciseNames: [
      'Movilidad de cadera',
      'Gato-camello',
      'Rotación torácica',
      'Estiramiento de isquiotibiales',
      'Puente de glúteo',
      'Plancha',
    ],
    sessionCount: 8,
    completedSessionCount: 7,
    completionRate: 0.875,
  },
  {
    routineId: 1004,
    intensityLevel: 'LOW',
    clientId: 11,
    clientName: 'Sofía León',
    exerciseIds: [1, 2, 3, 4, 5, 6],
    exerciseNames: [
      'Movilidad de cadera',
      'Gato-camello',
      'Rotación torácica',
      'Estiramiento de isquiotibiales',
      'Puente de glúteo',
      'Plancha',
    ],
    sessionCount: 6,
    completedSessionCount: 3,
    completionRate: 0.5,
  },
  {
    routineId: 41,
    intensityLevel: 'MEDIUM',
    clientId: 6,
    clientName: 'Cliente demo',
    exerciseIds: [1, 2, 3, 4, 5, 6],
    exerciseNames: [
      'Sentadilla con barra',
      'Press de banca',
      'Remo con barra',
      'Peso muerto rumano',
      'Plancha',
      'Estiramiento de isquiotibiales',
    ],
    sessionCount: 20,
    completedSessionCount: 17,
    completionRate: 0.85,
  },
];

/** Demo routine options per program; REP-04 only offers the approved ones. */
const routineOptionsByProgram: Record<number, RoutineOption[]> = {
  1: [
    {
      routineId: 1001,
      routineName: 'Fuerza tren superior',
      creationDate: '2026-11-25',
      status: 'APPROVED',
      intensityLevel: 'HIGH',
      exerciseCount: 8,
    },
    {
      routineId: 1002,
      routineName: 'Fuerza tren superior · ligera',
      creationDate: '2026-11-10',
      status: 'APPROVED',
      intensityLevel: 'MEDIUM',
      exerciseCount: 6,
    },
    {
      routineId: 1003,
      routineName: 'Fuerza tren inferior',
      creationDate: '2026-12-01',
      status: 'PENDING_REVIEW',
      intensityLevel: 'HIGH',
      exerciseCount: 7,
    },
  ],
  2: [
    {
      routineId: 1004,
      routineName: 'Movilidad y control articular',
      creationDate: '2026-11-20',
      status: 'APPROVED',
      intensityLevel: 'LOW',
      exerciseCount: 6,
    },
  ],
  3: [
    {
      routineId: 1005,
      routineName: 'Resistencia general',
      creationDate: '2026-12-03',
      status: 'DRAFT',
      intensityLevel: 'MEDIUM',
      exerciseCount: 5,
    },
  ],
};

const programDistributions: ProgramDistributionRow[] = [
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'HIGH',
    exerciseCount: 10,
    routineCount: 2,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'MEDIUM',
    exerciseCount: 8,
    routineCount: 2,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 2,
    muscleGroupName: 'Espalda',
    intensityLevel: 'HIGH',
    exerciseCount: 8,
    routineCount: 2,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 3,
    muscleGroupName: 'Pecho',
    intensityLevel: 'MEDIUM',
    exerciseCount: 6,
    routineCount: 2,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 4,
    muscleGroupName: 'Hombros',
    intensityLevel: 'LOW',
    exerciseCount: 3,
    routineCount: 1,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 5,
    muscleGroupName: 'Core',
    intensityLevel: 'MEDIUM',
    exerciseCount: 2,
    routineCount: 1,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 6,
    muscleGroupName: 'Brazos',
    intensityLevel: 'HIGH',
    exerciseCount: 2,
    routineCount: 1,
    programRoutineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 2,
    programName: 'Movilidad y control articular',
    muscleGroupId: 7,
    muscleGroupName: 'Cadera',
    intensityLevel: 'MEDIUM',
    exerciseCount: 7,
    routineCount: 2,
    programRoutineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 2,
    programName: 'Movilidad y control articular',
    muscleGroupId: 2,
    muscleGroupName: 'Espalda',
    intensityLevel: 'LOW',
    exerciseCount: 3,
    routineCount: 1,
    programRoutineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 2,
    programName: 'Movilidad y control articular',
    muscleGroupId: 5,
    muscleGroupName: 'Core',
    intensityLevel: 'LOW',
    exerciseCount: 2,
    routineCount: 1,
    programRoutineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 3,
    programName: 'Acondicionamiento general',
    muscleGroupId: null,
    muscleGroupName: null,
    intensityLevel: null,
    exerciseCount: 0,
    routineCount: 0,
    programRoutineCount: 0,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
];

const intensityPerformanceCorrelations: IntensityPerformanceCorrelation[] = [
  {
    programId: 1,
    programName: 'Fuerza general',
    correlation: 0.72,
    observationCount: 18,
    calculationStatus: 'CALCULATED',
  },
  {
    programId: 2,
    programName: 'Movilidad y control articular',
    correlation: null,
    observationCount: 1,
    calculationStatus: 'INSUFFICIENT_DATA',
  },
  {
    programId: 3,
    programName: 'Acondicionamiento general',
    correlation: null,
    observationCount: 4,
    calculationStatus: 'NO_VARIANCE',
  },
];

const exerciseAbandonmentReport: ExerciseAbandonmentReport = {
  available: false,
  status: 'DEFINITION_PENDING',
  reason: 'Exercise-level abandonment is not defined by the current session completion data.',
  rows: [],
};

const adjustmentCohortComparisons: AdjustmentCohortComparison[] = [
  {
    siteId: 1,
    siteName: 'Sede Vedado',
    programId: 1,
    programName: 'Fuerza general',
    adjustmentClientCount: 5,
    adjustmentCohortCompletionRate: 0.72,
    siteAverageCompletionRate: 0.81,
  },
  {
    siteId: 2,
    siteName: 'Sede Miramar',
    programId: 2,
    programName: 'Movilidad y control articular',
    adjustmentClientCount: 0,
    adjustmentCohortCompletionRate: null,
    siteAverageCompletionRate: 0.64,
  },
];

function copy<T>(value: T): T {
  return structuredClone(value);
}

/** In-memory report data used by the frontend demo and local development. */
export const reportsApiMock: ReportsApi = {
  /** Loads deterministic REP-01 mock rows. */
  async getRep01(filters: Rep01Filters): Promise<Rep01Result[]> {
    const programId = Number(filters.idWorkoutProgram);
    return copy(
      rep01Rows
        .filter(
          (row) =>
            row.programId === programId &&
            inInclusiveDateRange(row.creationDate, filters.startDate, filters.endDate),
        )
        .map(({ programId: _programId, ...row }) => row),
    );
  },

  /** Loads deterministic REP-02 mock rows. */
  async getRep02(filters: Rep02Filters): Promise<Rep02Result[]> {
    const programId = Number(filters.idWorkoutProgram);
    return copy(
      rep02Rows
        .filter(
          (row) =>
            row.programId === programId &&
            inInclusiveDateRange(row.usageDate, filters.startDate, filters.endDate),
        )
        .map(({ programId: _programId, usageDate: _usageDate, ...row }) => row),
    );
  },

  /** Loads deterministic REP-03 mock rows. */
  async getRep03(filters: Rep03Filters): Promise<Rep03Result[]> {
    const reviewerId = String(filters.idReviewer);
    return copy(
      rep03Rows.filter(
        (row) =>
          row.idReviewer === reviewerId &&
          inInclusiveDateRange(row.validationDate, filters.startDate, filters.endDate),
      ),
    );
  },
  /** Returns demo routine options used to select a routine in REP-04. */
  async getRoutineOptions(programId) {
    return copy(routineOptionsByProgram[programId] ?? []);
  },

  /** Returns demo performance rows for the selected routine. */
  async getRoutinePerformance(routineId) {
    return copy(routinePerformanceRows.filter((row) => String(row.routineId) === routineId));
  },

  /** Returns demo program distributions with the backend's unspecified balance status. */
  async getProgramDistributions() {
    return copy(programDistributions);
  },

  /** Returns demo correlation results covering calculated and unavailable cases. */
  async getIntensityPerformanceCorrelations() {
    return copy(intensityPerformanceCorrelations);
  },

  /** Returns the explicit pending-definition state used by the backend. */
  async getExerciseAbandonmentReport() {
    return copy(exerciseAbandonmentReport);
  },

  /** Returns demo adjustment-cohort comparisons, including a missing cohort. */
  async getAdjustmentCohortComparisons() {
    return copy(adjustmentCohortComparisons);
  },
};
