import type { RoutineStatus } from '../../../shared/types/routine';

/** Filters for REP-01 and REP-02. */
export interface WorkoutProgramReportFilters {
  idWorkoutProgram: string | number;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** Filters for REP-01. */
export type Rep01Filters = WorkoutProgramReportFilters;
/** Filters for REP-02. */
export type Rep02Filters = WorkoutProgramReportFilters;

/** Filters for REP-03. */
export interface Rep03Filters {
  idReviewer: string | number;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** REP-01 result row. */
export interface Rep01Result {
  idRoutine: number;
  status: RoutineStatus;
  idTrainerCreator: number;
  trainerName: string;
  creationDate: string;
  totalExercises: number;
  intensityLevel: string;
  cardioRatio: number;
  strengthRatio: number;
  flexibilityRatio: number;
  coveredMuscleGroupIds: number[];
  /** Optional routine name from backend (snake_case `routine_name`). */
  routineName?: string | null;
}

/** REP-02 result row. */
export interface Rep02Result {
  idExercise: number;
  exerciseName: string;
  routineIntensity: string;
  idMuscleGroup: number;
  muscleGroupName: string;
  usageCount: number;
}

/** REP-03 result row. */
export interface Rep03Result {
  idValidation: number;
  idRoutine: number;
  /** Name the trainer gave the routine, when the backend provides it. */
  routineName: string | undefined;
  idReviewer: string | number;
  reviewerName: string;
  validationDate: string;
  decision: string;
  observations: string | null;
}

/** One client's performance data for a selected routine (REP-04). */
export interface RoutinePerformanceRow {
  /** Routine identifier. */
  routineId: number;
  /** Target intensity stored on the routine, when present. */
  intensityLevel: string | null;
  /** Assigned client, or `null` when the routine has no assignments. */
  clientId: number | null;
  /** Client name, or `null` when the routine has no assignments. */
  clientName: string | null;
  /** Exercise identifiers in the routine. */
  exerciseIds: number[];
  /** Exercise names in the routine. */
  exerciseNames: string[];
  /** Number of sessions recorded for this client and routine. */
  sessionCount: number;
  /** Number of sessions marked complete. */
  completedSessionCount: number;
  /** Completion fraction from 0 to 1, or `null` when there are no sessions. */
  completionRate: number | null;
}

/** Routine metadata used to populate REP-04's staff selector. */
export interface RoutineOption {
  /** Routine identifier. */
  routineId: number;
  /** Name the trainer gave the routine. */
  routineName: string;
  /** Routine creation date. */
  creationDate: string;
  /** Lifecycle status; only approved routines are assigned to clients. */
  status: string;
  /** Routine target intensity. */
  intensityLevel: string;
  /** Number of exercises in the routine. */
  exerciseCount: number;
}

/** Exercise distribution for one program, muscle group and intensity (REP-05). */
export interface ProgramDistributionRow {
  /** Training program identifier. */
  programId: number;
  /** Training program name. */
  programName: string;
  /** Muscle group identifier, or `null` when no exercises are present. */
  muscleGroupId: number | null;
  /** Muscle group name, or `null` when no exercises are present. */
  muscleGroupName: string | null;
  /** Routine intensity, or `null` when no routines are present. */
  intensityLevel: string | null;
  /** Exercise-use count for this group. */
  exerciseCount: number;
  /** Number of routines represented in this row. */
  routineCount: number;
  /** Approved routines of the whole program (the same on every row of the program). */
  programRoutineCount: number;
  /** Whether the balance criterion is met; currently `null` until defined. */
  balanceCriteriaMet: boolean | null;
  /** Backend status explaining whether balance could be evaluated. */
  balanceStatus: string;
}

/** Correlation result for one program (REP-06a). */
export interface IntensityPerformanceCorrelation {
  /** Training program identifier. */
  programId: number;
  /** Training program name. */
  programName: string;
  /** Pearson correlation, or `null` when it cannot be calculated. */
  correlation: number | null;
  /** Number of observations used in the calculation. */
  observationCount: number;
  /** Backend calculation state, such as `CALCULATED` or `NO_VARIANCE`. */
  calculationStatus: string;
}

/** Backend availability response for the exercise abandonment ranking (REP-06b). */
export interface ExerciseAbandonmentReport {
  /** Whether the backend has enough definition and data to rank exercises. */
  available: boolean;
  /** Stable backend state used to choose a localized UI message. */
  status: string;
  /** Backend explanation; presentation should use a localized message by status. */
  reason: string;
  /** Ranking rows are not yet defined by the backend contract. */
  rows: unknown[];
}

/** Comparison of adjustment clients' completion rates with their site's average (REP-06c). */
export interface AdjustmentCohortComparison {
  /** Site identifier. */
  siteId: number;
  /** Site name. */
  siteName: string;
  /** Training program identifier. */
  programId: number;
  /** Training program name. */
  programName: string;
  /** Number of clients in the adjustment cohort. */
  adjustmentClientCount: number;
  /** Cohort completion fraction, or `null` when unavailable. */
  adjustmentCohortCompletionRate: number | null;
  /** Site completion fraction for the same program, or `null` when unavailable. */
  siteAverageCompletionRate: number | null;
}

/** Data access contract for reports REP-01 through REP-06. */
export interface ReportsApi {
  getRep01(filters: Rep01Filters): Promise<Rep01Result[]>;
  getRep02(filters: Rep02Filters): Promise<Rep02Result[]>;
  getRep03(filters: Rep03Filters): Promise<Rep03Result[]>;
  /** Lists routines in one program for the REP-04 staff selector. */
  getRoutineOptions(programId: number): Promise<RoutineOption[]>;
  /** Loads performance rows for one routine. */
  getRoutinePerformance(routineId: string): Promise<RoutinePerformanceRow[]>;
  /** Loads distribution rows for every program. */
  getProgramDistributions(): Promise<ProgramDistributionRow[]>;
  /** Loads intensity/performance correlations for every program. */
  getIntensityPerformanceCorrelations(): Promise<IntensityPerformanceCorrelation[]>;
  /** Loads the availability state for the exercise abandonment ranking. */
  getExerciseAbandonmentReport(): Promise<ExerciseAbandonmentReport>;
  /** Loads adjustment-cohort comparisons for every site and program. */
  getAdjustmentCohortComparisons(): Promise<AdjustmentCohortComparison[]>;
}
