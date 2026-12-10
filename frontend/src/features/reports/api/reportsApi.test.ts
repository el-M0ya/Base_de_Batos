import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { reportsApi } from './reportsApi';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reportsApi', () => {
  it('gets REP-01 with numeric program id and optional inclusive dates', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_routine: 101,
        status: 'APPROVED',
        id_trainer_creator: 7,
        trainer_name: 'Marcos García',
        creation_date: '2026-12-01',
        total_exercises: 8,
        intensity_level: 'MEDIUM',
        cardio_ratio: 25,
        strength_ratio: 50,
        flexibility_ratio: 25,
        covered_muscle_group_ids: [1, 3],
      },
    ]);

    const result = await reportsApi.getRep01({
      idWorkoutProgram: '11',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(get).toHaveBeenCalledWith('/reports/rep-01/routines-by-program', {
      params: {
        id_workout_program: 11,
        start_date: '2026-12-01',
        end_date: '2026-12-31',
      },
    });
    expect(result).toEqual([
      {
        idRoutine: 101,
        status: 'APPROVED',
        idTrainerCreator: 7,
        trainerName: 'Marcos García',
        creationDate: '2026-12-01',
        totalExercises: 8,
        intensityLevel: 'MEDIUM',
        cardioRatio: 25,
        strengthRatio: 50,
        flexibilityRatio: 25,
        coveredMuscleGroupIds: [1, 3],
      },
    ]);
  });

  it('omits absent optional dates and sends numeric program id for REP-02', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_exercise: 31,
        exercise_name: 'Sentadilla',
        routine_intensity: 'HIGH',
        id_muscle_group: 2,
        muscle_group_name: 'Piernas',
        usage_count: 4,
      },
    ]);

    const result = await reportsApi.getRep02({ idWorkoutProgram: '11' });

    expect(get).toHaveBeenCalledWith('/reports/rep-02/exercise-usage-by-program', {
      params: { id_workout_program: 11 },
    });
    expect(result).toEqual([
      {
        idExercise: 31,
        exerciseName: 'Sentadilla',
        routineIntensity: 'HIGH',
        idMuscleGroup: 2,
        muscleGroupName: 'Piernas',
        usageCount: 4,
      },
    ]);
  });

  it('sends numeric reviewer id and maps nullable observations for REP-03', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_validation: 501,
        id_routine: 101,
        id_reviewer: 7,
        reviewer_name: 'Marcos García',
        validation_date: '2026-12-05',
        decision: 'APPROVED',
        observations: null,
      },
      {
        id_validation: 502,
        id_routine: 102,
        id_reviewer: 7,
        reviewer_name: 'Marcos García',
        validation_date: '2026-12-06',
        decision: 'REJECTED',
        observations: 'Revisar la intensidad',
      },
    ]);

    const result = await reportsApi.getRep03({
      idReviewer: '7',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(get).toHaveBeenCalledWith('/reports/rep-03/validations-by-reviewer', {
      params: {
        id_reviewer: 7,
        start_date: '2026-12-01',
        end_date: '2026-12-31',
      },
    });
    expect(result).toEqual([
      {
        idValidation: 501,
        idRoutine: 101,
        idReviewer: 7,
        reviewerName: 'Marcos García',
        validationDate: '2026-12-05',
        decision: 'APPROVED',
        observations: null,
      },
      {
        idValidation: 502,
        idRoutine: 102,
        idReviewer: 7,
        reviewerName: 'Marcos García',
        validationDate: '2026-12-06',
        decision: 'REJECTED',
        observations: 'Revisar la intensidad',
      },
    ]);
  });
});
