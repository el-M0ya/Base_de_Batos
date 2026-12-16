import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from './httpClient';
import { loadAdminReportOptions } from './adminReportOptions';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('loadAdminReportOptions', () => {
  it('returns active trainers and every program from the neutral directory endpoints', async () => {
    vi.stubEnv('VITE_API_MODE', 'real');
    vi.spyOn(httpClient, 'get').mockImplementation((path: string) => {
      if (path === '/users') {
        return Promise.resolve([
          {
            id_user: 7,
            name: 'Marcos García',
            email: 'trainer@forjafit.demo',
            role: 'TRAINER',
            active: true,
          },
          {
            id_user: 8,
            name: 'Ana Lorente',
            email: 'chief@forjafit.demo',
            role: 'TRAINER',
            active: false,
          },
          {
            id_user: 9,
            name: 'Rodrigo Ramos',
            email: 'client@forjafit.demo',
            role: 'CLIENT',
            active: true,
          },
        ]);
      }
      if (path === '/training-programs') {
        return Promise.resolve([
          { id_workout_program: 11, name: 'Fuerza' },
          { id_workout_program: 10, name: 'Movilidad' },
        ]);
      }
      throw new Error(`Unexpected GET ${path}`);
    });

    await expect(loadAdminReportOptions()).resolves.toEqual({
      trainers: [{ id: '7', name: 'Marcos García', email: 'trainer@forjafit.demo' }],
      programs: [
        { id: '11', name: 'Fuerza' },
        { id: '10', name: 'Movilidad' },
      ],
    });
  });

  it('returns deterministic mock-compatible admin options outside real mode', async () => {
    vi.stubEnv('VITE_API_MODE', 'mock');
    vi.spyOn(httpClient, 'get');

    await expect(loadAdminReportOptions()).resolves.toEqual({
      trainers: [
        { id: 'user-trainer@forjafit.demo', name: 'Marcos García', email: 'trainer@forjafit.demo' },
        { id: 'user-chief@forjafit.demo', name: 'Ana Lorente', email: 'chief@forjafit.demo' },
      ],
      programs: [
        { id: '1', name: 'Fuerza general' },
        { id: '2', name: 'Movilidad y control articular' },
        { id: '3', name: 'Acondicionamiento general' },
      ],
    });
    expect(httpClient.get).not.toHaveBeenCalled();
  });
});
