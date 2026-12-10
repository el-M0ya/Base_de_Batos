import { httpClient } from '../../../shared/api/httpClient';
import type { Rep01Result, Rep02Result, Rep03Result, ReportsApi } from './types';

interface RawRep01Result {
  id_routine: number;
  status: string;
  id_trainer_creator: number;
  trainer_name: string;
  creation_date: string;
  total_exercises: number;
  intensity_level: string;
  cardio_ratio: number;
  strength_ratio: number;
  flexibility_ratio: number;
  covered_muscle_group_ids: number[];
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
  id_reviewer: number;
  reviewer_name: string;
  validation_date: string;
  decision: string;
  observations: string | null;
}

/** Real HTTP implementation of the reports API. */
export const reportsApi: ReportsApi = {
  /** Lists routines associated with a workout program. */
  async getRep01(filters) {
    const rows = await httpClient.get<RawRep01Result[]>('/reports/rep-01/routines-by-program', {
      params: {
        id_workout_program: Number(filters.idWorkoutProgram),
        start_date: filters.startDate,
        end_date: filters.endDate,
      },
    });
    return rows.map((row): Rep01Result => ({
      idRoutine: row.id_routine,
      status: row.status,
      idTrainerCreator: row.id_trainer_creator,
      trainerName: row.trainer_name,
      creationDate: row.creation_date,
      totalExercises: row.total_exercises,
      intensityLevel: row.intensity_level,
      cardioRatio: row.cardio_ratio,
      strengthRatio: row.strength_ratio,
      flexibilityRatio: row.flexibility_ratio,
      coveredMuscleGroupIds: row.covered_muscle_group_ids,
    }));
  },

  /** Lists exercise usage associated with a workout program. */
  async getRep02(filters) {
    const rows = await httpClient.get<RawRep02Result[]>(
      '/reports/rep-02/exercise-usage-by-program',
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

  /** Lists validations reviewed by a specific reviewer. */
  async getRep03(filters) {
    const rows = await httpClient.get<RawRep03Result[]>('/reports/rep-03/validations-by-reviewer', {
      params: {
        id_reviewer: Number(filters.idReviewer),
        start_date: filters.startDate,
        end_date: filters.endDate,
      },
    });
    return rows.map((row): Rep03Result => ({
      idValidation: row.id_validation,
      idRoutine: row.id_routine,
      idReviewer: row.id_reviewer,
      reviewerName: row.reviewer_name,
      validationDate: row.validation_date,
      decision: row.decision,
      observations: row.observations,
    }));
  },
};
