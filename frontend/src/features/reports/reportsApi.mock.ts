import type {
  AdjustmentCohortComparison,
  ExerciseAbandonmentReport,
  IntensityPerformanceCorrelation,
  ProgramDistributionRow,
  ReportsApi,
  RoutineOption,
  RoutinePerformanceRow,
} from './reportsApi';

const routinePerformanceRows: RoutinePerformanceRow[] = [
  {
    routineId: 1001,
    intensityLevel: 'MEDIUM',
    clientId: 4,
    clientName: 'Elena Valdés',
    exerciseIds: [12, 18],
    exerciseNames: ['Sentadilla', 'Peso muerto rumano'],
    sessionCount: 8,
    completedSessionCount: 7,
    completionRate: 0.875,
  },
  {
    routineId: 1001,
    intensityLevel: 'MEDIUM',
    clientId: 5,
    clientName: 'Carlos Mendieta',
    exerciseIds: [12, 18],
    exerciseNames: ['Sentadilla', 'Peso muerto rumano'],
    sessionCount: 6,
    completedSessionCount: 4,
    completionRate: 0.667,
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
    sessionCount: 8,
    completedSessionCount: 7,
    completionRate: 0.875,
  },
];

const routineOptionsByProgram: Record<number, RoutineOption[]> = {
  1: [
    {
      routineId: 1001,
      creationDate: '2026-11-25',
      intensityLevel: 'HIGH',
      exerciseCount: 8,
    },
  ],
  2: [
    {
      routineId: 1004,
      creationDate: '2026-11-20',
      intensityLevel: 'MEDIUM',
      exerciseCount: 6,
    },
  ],
};

const programDistributions: ProgramDistributionRow[] = [
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'MEDIUM',
    exerciseCount: 18,
    routineCount: 4,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 2,
    muscleGroupName: 'Espalda',
    intensityLevel: 'HIGH',
    exerciseCount: 12,
    routineCount: 3,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 2,
    programName: 'Acondicionamiento',
    muscleGroupId: 3,
    muscleGroupName: 'Pecho',
    intensityLevel: 'LOW',
    exerciseCount: 9,
    routineCount: 2,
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
    programName: 'Acondicionamiento',
    correlation: null,
    observationCount: 1,
    calculationStatus: 'INSUFFICIENT_DATA',
  },
  {
    programId: 3,
    programName: 'Movilidad',
    correlation: null,
    observationCount: 4,
    calculationStatus: 'NO_VARIANCE',
  },
];

const exerciseAbandonmentReport: ExerciseAbandonmentReport = {
  available: false,
  status: 'DEFINITION_PENDING',
  reason:
    'Exercise-level abandonment is not defined by the current session completion data.',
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
    programName: 'Acondicionamiento',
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
