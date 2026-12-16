import { describe, expect, it } from 'vitest';
import type { ReportsApi } from './types';
import { reportsApi } from './reportsApi';
import { reportsApiMock } from './reportsApi.mock';

const realApi: ReportsApi = reportsApi;
const mockApi: ReportsApi = reportsApiMock;

describe('reportsApiMock', () => {
  it('implements the same ReportsApi contract as the real adapter', () => {
    expect(realApi.getRep01).toBeTypeOf('function');
    expect(mockApi.getRep01).toBeTypeOf('function');
    expect(realApi.getRep02).toBeTypeOf('function');
    expect(mockApi.getRep02).toBeTypeOf('function');
    expect(realApi.getRep03).toBeTypeOf('function');
    expect(mockApi.getRep03).toBeTypeOf('function');
  });

  it('filters REP-01 by program and inclusive creation dates', async () => {
    const rows = await mockApi.getRep01({
      idWorkoutProgram: '11',
      startDate: '2026-11-25',
      endDate: '2026-11-29',
    });

    expect(rows.map((row) => row.idRoutine)).toEqual([1001, 1007]);
  });

  it('filters REP-02 by program and inclusive date range', async () => {
    const rows = await mockApi.getRep02({
      idWorkoutProgram: 11,
      startDate: '2026-11-25',
      endDate: '2026-12-31',
    });

    expect(rows.length).toBeGreaterThan(0);
    expect(new Set(rows.map((row) => row.routineIntensity)).size).toBeGreaterThan(1);
    expect(new Set(rows.map((row) => row.idMuscleGroup)).size).toBeGreaterThan(1);
  });

  it('filters REP-03 by reviewer and inclusive validation dates', async () => {
    const rows = await mockApi.getRep03({
      idReviewer: 'user-chief@forjafit.demo',
      startDate: '2026-12-01',
      endDate: '2026-12-05',
    });

    expect(rows.map((row) => row.idValidation)).toEqual([501, 502]);
    expect(rows.some((row) => row.observations === null)).toBe(true);
  });

  it('returns empty lists for unknown identifiers and unmatched dates', async () => {
    await expect(mockApi.getRep01({ idWorkoutProgram: '9999' })).resolves.toEqual([]);
    await expect(mockApi.getRep02({ idWorkoutProgram: '9999' })).resolves.toEqual([]);
    await expect(mockApi.getRep03({ idReviewer: '9999' })).resolves.toEqual([]);
    await expect(
      mockApi.getRep03({
        idReviewer: 'user-chief@forjafit.demo',
        startDate: '2099-01-01',
        endDate: '2099-01-31',
      }),
    ).resolves.toEqual([]);
  });

  it('returns complete REP-01, REP-02 and REP-03 structures', async () => {
    const rep01 = await mockApi.getRep01({ idWorkoutProgram: '11' });
    const rep02 = await mockApi.getRep02({ idWorkoutProgram: '11' });
    const rep03 = await mockApi.getRep03({ idReviewer: 'user-chief@forjafit.demo' });

    expect(rep01[0]).toMatchObject({
      idRoutine: expect.any(Number),
      status: expect.any(String),
      idTrainerCreator: expect.any(Number),
      trainerName: expect.any(String),
      creationDate: expect.any(String),
      totalExercises: expect.any(Number),
      intensityLevel: expect.any(String),
      cardioRatio: expect.any(Number),
      strengthRatio: expect.any(Number),
      flexibilityRatio: expect.any(Number),
      coveredMuscleGroupIds: expect.any(Array),
    });
    expect(rep02[0]).toMatchObject({
      idExercise: expect.any(Number),
      exerciseName: expect.any(String),
      routineIntensity: expect.any(String),
      idMuscleGroup: expect.any(Number),
      muscleGroupName: expect.any(String),
      usageCount: expect.any(Number),
    });
    expect(rep03[0]).toMatchObject({
      idValidation: expect.any(Number),
      idRoutine: expect.any(Number),
      idReviewer: expect.any(String),
      reviewerName: expect.any(String),
      validationDate: expect.any(String),
      decision: expect.any(String),
    });
    expect(rep03[0]?.observations === null || typeof rep03[0]?.observations === 'string').toBe(
      true,
    );
  });
});
