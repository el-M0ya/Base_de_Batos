import { beforeEach, describe, expect, it } from 'vitest';
import { resetTrainingSessionApiMock, trainingSessionApiMock } from './trainingSessionApi.mock';

beforeEach(() => {
  resetTrainingSessionApiMock();
});

describe('trainingSessionApiMock', () => {
  it('lists sessions only for the requested assignment', async () => {
    const sessions = await trainingSessionApiMock.listForAssignment('assignment-41');

    expect(sessions).toHaveLength(2);
    expect(sessions.every((session) => session.assignmentId === 'assignment-41')).toBe(true);
  });

  it('registers a session and exposes it in history', async () => {
    const created = await trainingSessionApiMock.register('assignment-41', {
      sessionDate: '2026-12-09',
      startTime: '18:00',
      endTime: '19:15',
      intensityPerceived: 8,
      completed: true,
      observations: '  Buena sesión  ',
    });

    expect(created.observations).toBe('Buena sesión');
    expect(await trainingSessionApiMock.listForAssignment('assignment-41')).toHaveLength(3);
  });

  it('rejects duplicate assignment/date pairs and invalid intensity', async () => {
    await expect(
      trainingSessionApiMock.register('assignment-41', {
        sessionDate: '2026-12-02',
        startTime: '18:00',
        endTime: '19:15',
        intensityPerceived: 8,
        completed: true,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE_RESOURCE' });

    await expect(
      trainingSessionApiMock.register('assignment-41', {
        sessionDate: '2026-12-10',
        startTime: '18:00',
        endTime: '19:15',
        intensityPerceived: 11,
        completed: true,
      }),
    ).rejects.toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
  });
});
