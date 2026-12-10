import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../shared/api/httpClient';
import { trainingSessionApi } from './trainingSessionApi';

const rawSession = {
  id_session: 17,
  id_assignment: 5,
  session_date: '2026-12-09',
  start_time: '18:00:00',
  end_time: '19:15:00',
  intensity_perceived: 8,
  completed: true,
  observations: '  Buena sesión  ',
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('trainingSessionApi', () => {
  it('maps session history to the frontend model', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([
      rawSession,
      { ...rawSession, id_session: 16, observations: null },
    ]);

    const sessions = await trainingSessionApi.listForAssignment('5');

    expect(sessions).toEqual([
      {
        id: '17',
        assignmentId: '5',
        sessionDate: '2026-12-09',
        startTime: '18:00:00',
        endTime: '19:15:00',
        intensityPerceived: 8,
        completed: true,
        observations: '  Buena sesión  ',
      },
      {
        id: '16',
        assignmentId: '5',
        sessionDate: '2026-12-09',
        startTime: '18:00:00',
        endTime: '19:15:00',
        intensityPerceived: 8,
        completed: true,
      },
    ]);
  });

  it('uses the assignment session endpoints with encoded ids', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([rawSession]);
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawSession);

    await trainingSessionApi.listForAssignment('assignment 5');
    await trainingSessionApi.register('assignment 5', {
      sessionDate: '2026-12-09',
      startTime: '18:00',
      endTime: '19:15',
      intensityPerceived: 8,
      completed: true,
      observations: ' Buena sesión ',
    });

    expect(get).toHaveBeenCalledWith('/assignments/assignment%205/sessions');
    expect(post).toHaveBeenCalledWith('/assignments/assignment%205/sessions', {
      session_date: '2026-12-09',
      start_time: '18:00',
      end_time: '19:15',
      intensity_perceived: 8,
      completed: true,
      observations: ' Buena sesión ',
    });
  });
});
