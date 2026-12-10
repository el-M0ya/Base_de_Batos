import { httpClient } from '../../../shared/api/httpClient';
import type { ReportsApi } from './types';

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
