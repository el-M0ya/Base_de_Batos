import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from './httpClient';
import { loadClientOptions, loadProgramOptions } from './staffOptions';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadClientOptions', () => {
  it('maps the proposed GET /clients rows and sorts them by name', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([
      { id_user: 5, name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' },
      { id_user: 6, name: 'Elena Valdés', email: 'elena@x.demo' },
    ]);

    const clients = await loadClientOptions();

    expect(get).toHaveBeenCalledWith('/clients');
    expect(clients).toEqual([
      { id: '6', name: 'Elena Valdés', email: 'elena@x.demo' },
      { id: '5', name: 'Rodrigo Ramos', email: 'rodrigo@x.demo' },
    ]);
  });
});

describe('loadProgramOptions', () => {
  const rows = [
    { id_workout_program: 10, name: 'Movilidad', can_generate: true, can_validate: false },
    { id_workout_program: 11, name: 'Fuerza', can_generate: false, can_validate: true },
  ];

  it('loads every program for administrators', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue(rows);

    const programs = await loadProgramOptions('administrator');

    expect(get).toHaveBeenCalledWith('/training-programs');
    expect(programs).toEqual([
      { id: '11', name: 'Fuerza' },
      { id: '10', name: 'Movilidad' },
    ]);
  });

  it("loads only the trainer's authorized programs", async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue(rows);

    await loadProgramOptions('trainer');

    expect(get).toHaveBeenCalledWith('/training-programs/authorized');
  });
});
