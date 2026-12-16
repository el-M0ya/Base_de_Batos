import { httpClient } from '../../../shared/api/httpClient';
import { routineName } from '../../../shared/i18n/routineName';
import type { Rep01Result, Rep02Result, Rep03Result, ReportsApi } from './types';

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
  /** Requested in backend issue #241; until then the routine shows "Rutina #id". */
  routine_name?: string | null;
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

interface RawRep01Result {
  id_routine: number;
  status: string;
  id_trainer_creator: number;
  trainer_name: string;
  creation_date: string;
  total_exercises: number;
  intensity_level: string;
  cardio_ratio: DecimalValue;
  strength_ratio: DecimalValue;
  flexibility_ratio: DecimalValue;
  covered_muscle_group_ids: number[];
  /** Optional routine name from backend (issue #241). */
  routine_name?: string | null;
}

interface RawRep02Result {
  id_exercise: number;
  exercise_name: string;
  routine_intensity: string;
  id_muscle_group: number;
  muscle_group_name: string;
  usage_count: number;
}

interface RawRep03Result {
  id_validation: number;
  id_routine: number;
  /** Requested in backend issue #241; until then the routine shows its name. */
  routine_name?: string | null;
  id_reviewer: number;
  reviewer_name: string;
  validation_date: string;
  decision: string;
  observations: string | null;
}

/** Real HTTP adapter for the REP-04 to REP-06 report endpoints. */
export const reportsApi: ReportsApi = {
  /** Loads REP-01 routines for a workout program. */
  async getRep01(filters) {
    const rows = await httpClient.get<RawRep01Result[]>(
      `${REPORTS_ENDPOINT}/rep-01/routines-by-program`,
      {
        params: {
          id_workout_program: Number(filters.idWorkoutProgram),
          start_date: filters.startDate,
          end_date: filters.endDate,
        },
      },
    );
    return rows.map((row): Rep01Result => ({
      idRoutine: row.id_routine,
      status: row.status,
      idTrainerCreator: row.id_trainer_creator,
      trainerName: row.trainer_name,
      creationDate: row.creation_date,
      totalExercises: row.total_exercises,
      intensityLevel: row.intensity_level,
      cardioRatio: toRate(row.cardio_ratio) ?? 0,
      strengthRatio: toRate(row.strength_ratio) ?? 0,
      flexibilityRatio: toRate(row.flexibility_ratio) ?? 0,
      coveredMuscleGroupIds: row.covered_muscle_group_ids,
      routineName: row.routine_name ?? null,
    }));
  },

  /** Loads REP-02 exercise usage for a workout program. */
  async getRep02(filters) {
    const rows = await httpClient.get<RawRep02Result[]>(
      `${REPORTS_ENDPOINT}/rep-02/exercise-usage-by-program`,
      {
        params: {
          id_workout_program: Number(filters.idWorkoutProgram),
          start_date: filters.startDate,
          end_date: filters.endDate,
        },
      },
    );
    return rows.map((row): Rep02Result => ({
      idExercise: row.id_exercise,
      exerciseName: row.exercise_name,
      routineIntensity: row.routine_intensity,
      idMuscleGroup: row.id_muscle_group,
      muscleGroupName: row.muscle_group_name,
      usageCount: row.usage_count,
    }));
  },

  /** Loads REP-03 validations for a reviewer. */
  async getRep03(filters) {
    // Convert reviewer ID to number for backend, validating the conversion
    const reviewerId = Number(filters.idReviewer);
    if (!Number.isInteger(reviewerId) || reviewerId <= 0) {
      throw new Error(`Invalid reviewer ID for REP-03: ${String(filters.idReviewer)}`);
    }
    const rows = await httpClient.get<RawRep03Result[]>(
      `${REPORTS_ENDPOINT}/rep-03/validations-by-reviewer`,
      {
        params: {
          id_reviewer: reviewerId,
          start_date: filters.startDate,
          end_date: filters.endDate,
        },
      },
    );
    return rows.map((row): Rep03Result => ({
      idValidation: row.id_validation,
      idRoutine: row.id_routine,
      routineName: row.routine_name ?? undefined,
      // Convert backend numeric ID to string for frontend consistency
      idReviewer: String(row.id_reviewer),
      reviewerName: row.reviewer_name,
      validationDate: row.validation_date,
      decision: row.decision,
      observations: row.observations,
    }));
  },

  /** Loads routine options from the existing REP-01 query for one program. */
  async getRoutineOptions(programId) {
    const rows = await httpClient.get<RawRoutineOption[]>(
      `${REPORTS_ENDPOINT}/rep-01/routines-by-program`,
      { params: { id_workout_program: programId } },
    );
    return rows.map((row) => ({
      routineId: row.id_routine,
      routineName: routineName(row.routine_name, row.id_routine),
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
