import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { reportsApi } from './reportsApi';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reportsApi', () => {
  it('sends REP-01 numeric program and optional date params', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([]);
    await reportsApi.getRep01({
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
  });

  it('converts REP-04 completion rates sent as Decimal strings into numbers', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_routine: 7,
        intensity_level: 'MEDIUM',
        id_client: 5,
        client_name: 'Rodrigo Ramos',
        exercise_ids: [1, 2],
        exercise_names: ['Sentadilla', 'Plancha'],
        session_count: 4,
        completed_session_count: 3,
        completion_rate: '0.7500',
      },
      {
        id_routine: 7,
        intensity_level: 'MEDIUM',
        id_client: 6,
        client_name: 'Elena Valdés',
        exercise_ids: [1, 2],
        exercise_names: ['Sentadilla', 'Plancha'],
        session_count: 0,
        completed_session_count: 0,
        completion_rate: null,
      },
    ]);

    const rows = await reportsApi.getRoutinePerformance('7');

    expect(get).toHaveBeenCalledWith('/reports/rep-04/routine-performance', {
      params: { id_routine: '7' },
    });
    expect(rows.map((row) => row.completionRate)).toEqual([0.75, null]);
  });

  it('converts REP-06c cohort and site rates sent as Decimal strings into numbers', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([
      {
        id_site: 1,
        site_name: 'Centro',
        id_workout_program: 2,
        program_name: 'Fuerza',
        adjustment_client_count: 3,
        adjustment_cohort_completion_rate: '0.50',
        site_average_completion_rate: null,
      },
    ]);

    const [row] = await reportsApi.getAdjustmentCohortComparisons();

    expect(row?.adjustmentCohortCompletionRate).toBe(0.5);
    expect(row?.siteAverageCompletionRate).toBeNull();
  });
});
