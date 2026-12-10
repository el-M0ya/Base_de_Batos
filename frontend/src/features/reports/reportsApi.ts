import { httpClient } from '../../shared/api/httpClient';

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
  /** Routine creation date. */
  creationDate: string;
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

/** Data access contract for reports REP-04 through REP-06. */
export interface ReportsApi {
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

/** A Python `Decimal` as Pydantic serializes it (`"0.75"`); numbers are accepted too. */
type DecimalValue = string | number;

/**
 * Converts a backend `Decimal` rate to a number, keeping `null` (no data).
 *
 * @param value - Rate as the backend sends it.
 * @returns The rate as a number, or `null`.
 */
function toRate(value: DecimalValue | null): number | null {
  return value === null ? null : Number(value);
}

interface RawRoutinePerformanceRow {
  id_routine: number;
  intensity_level: string | null;
  id_client: number | null;
  client_name: string | null;
  exercise_ids: number[];
  exercise_names: string[];
  session_count: number;
  completed_session_count: number;
  /** Backend `Decimal`, sent as a JSON string. */
  completion_rate: DecimalValue | null;
}

interface RawRoutineOption {
  id_routine: number;
  creation_date: string;
  intensity_level: string;
  total_exercises: number;
}

interface RawProgramDistributionRow {
  id_workout_program: number;
  program_name: string;
  id_muscle_group: number | null;
  muscle_group_name: string | null;
  intensity_level: string | null;
  exercise_count: number;
  routine_count: number;
  balance_criteria_met: boolean | null;
  balance_status: string;
}

interface RawIntensityPerformanceCorrelation {
  id_workout_program: number;
  program_name: string;
  correlation: number | null;
  observation_count: number;
  calculation_status: string;
}

interface RawExerciseAbandonmentReport {
  available: boolean;
  status: string;
  reason: string;
  rows: unknown[];
}

interface RawAdjustmentCohortComparison {
  id_site: number;
  site_name: string;
  id_workout_program: number;
  program_name: string;
  adjustment_client_count: number;
  /** Backend `Decimal`, sent as a JSON string. */
  adjustment_cohort_completion_rate: DecimalValue | null;
  /** Backend `Decimal`, sent as a JSON string. */
  site_average_completion_rate: DecimalValue | null;
}

const REPORTS_ENDPOINT = '/reports';

/** Real HTTP adapter for the REP-04 to REP-06 report endpoints. */
export const reportsApi: ReportsApi = {
  /** Loads routine options from the existing REP-01 query for one program. */
  async getRoutineOptions(programId) {
    const rows = await httpClient.get<RawRoutineOption[]>(
      `${REPORTS_ENDPOINT}/rep-01/routines-by-program`,
      { params: { id_workout_program: programId } },
    );
    return rows.map((row) => ({
      routineId: row.id_routine,
      creationDate: row.creation_date,
      intensityLevel: row.intensity_level,
      exerciseCount: row.total_exercises,
    }));
  },

  /** Loads per-client performance for a selected routine. */
  async getRoutinePerformance(routineId) {
    const rows = await httpClient.get<RawRoutinePerformanceRow[]>(
      `${REPORTS_ENDPOINT}/rep-04/routine-performance`,
      { params: { id_routine: routineId } },
    );
    return rows.map((row) => ({
      routineId: row.id_routine,
      intensityLevel: row.intensity_level,
      clientId: row.id_client,
      clientName: row.client_name,
      exerciseIds: row.exercise_ids,
      exerciseNames: row.exercise_names,
      sessionCount: row.session_count,
      completedSessionCount: row.completed_session_count,
      completionRate: toRate(row.completion_rate),
    }));
  },

  /** Loads program distributions, including the backend's balance status. */
  async getProgramDistributions() {
    const rows = await httpClient.get<RawProgramDistributionRow[]>(
      `${REPORTS_ENDPOINT}/rep-05/program-distributions`,
    );
    return rows.map((row) => ({
      programId: row.id_workout_program,
      programName: row.program_name,
      muscleGroupId: row.id_muscle_group,
      muscleGroupName: row.muscle_group_name,
      intensityLevel: row.intensity_level,
      exerciseCount: row.exercise_count,
      routineCount: row.routine_count,
      balanceCriteriaMet: row.balance_criteria_met,
      balanceStatus: row.balance_status,
    }));
  },

  /** Loads the per-program correlation and calculation status. */
  async getIntensityPerformanceCorrelations() {
    const rows = await httpClient.get<RawIntensityPerformanceCorrelation[]>(
      `${REPORTS_ENDPOINT}/rep-06a/intensity-performance-correlations`,
    );
    return rows.map((row) => ({
      programId: row.id_workout_program,
      programName: row.program_name,
      correlation: row.correlation,
      observationCount: row.observation_count,
      calculationStatus: row.calculation_status,
    }));
  },

  /** Loads REP-06b without assuming a ranking-row shape the backend has not defined. */
  async getExerciseAbandonmentReport() {
    const report = await httpClient.get<RawExerciseAbandonmentReport>(
      `${REPORTS_ENDPOINT}/rep-06b/exercise-abandonment-ranking`,
    );
    return report;
  },

  /** Loads the cohort and site rates used by REP-06c. */
  async getAdjustmentCohortComparisons() {
    const rows = await httpClient.get<RawAdjustmentCohortComparison[]>(
      `${REPORTS_ENDPOINT}/rep-06c/adjustment-cohort-comparisons`,
    );
    return rows.map((row) => ({
      siteId: row.id_site,
      siteName: row.site_name,
      programId: row.id_workout_program,
      programName: row.program_name,
      adjustmentClientCount: row.adjustment_client_count,
      adjustmentCohortCompletionRate: toRate(row.adjustment_cohort_completion_rate),
      siteAverageCompletionRate: toRate(row.site_average_completion_rate),
    }));
  },
};
