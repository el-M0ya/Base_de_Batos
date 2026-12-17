import { describe, expect, it } from 'vitest';
import type { RoutineOption, RoutinePerformanceRow } from '../api/types';
import {
  approvedRoutineOptions,
  averageCompletion,
  comparisonClients,
  getRoutineCompletionTone,
  sortClientPerformances,
  summarizePerformance,
  toClientPerformances,
  toPdfRows,
  routineExerciseNames,
} from './routinePerformanceData';

function row(
  clientId: number | null,
  clientName: string | null,
  sessionCount: number,
  completedSessionCount: number,
): RoutinePerformanceRow {
  return {
    routineId: 1,
    intensityLevel: 'HIGH',
    clientId,
    clientName,
    exerciseIds: [1, 2],
    exerciseNames: ['Press de banca', 'Remo con barra'],
    sessionCount,
    completedSessionCount,
    completionRate: sessionCount === 0 ? null : completedSessionCount / sessionCount,
  };
}

function option(routineId: number, status: string, creationDate: string): RoutineOption {
  return {
    routineId,
    routineName: `Rutina ${routineId}`,
    creationDate,
    status,
    intensityLevel: 'MEDIUM',
    exerciseCount: 4,
  };
}

const rows = [
  row(1, 'Marta Gil', 10, 5),
  row(2, 'Pedro Sanz', 0, 0),
  row(3, 'Laura Pérez', 20, 19),
  row(4, 'Carlos Ruiz', 10, 8),
];
const clients = toClientPerformances(rows);

describe('REP-04 data', () => {
  it('keeps only approved routines, newest first', () => {
    const options = [
      option(1, 'APPROVED', '2026-11-01'),
      option(2, 'PENDING_REVIEW', '2026-12-01'),
      option(3, 'APPROVED', '2026-11-20'),
      option(4, 'REJECTED', '2026-11-25'),
    ];

    expect(approvedRoutineOptions(options).map((item) => item.routineId)).toEqual([3, 1]);
  });

  it('drops the row without client that the backend sends for unassigned routines', () => {
    const unassigned = [row(null, null, 0, 0)];

    expect(toClientPerformances(unassigned)).toEqual([]);
    expect(routineExerciseNames(unassigned)).toEqual(['Press de banca', 'Remo con barra']);
  });

  it('summarizes clients, sessions, mean completion and clients without sessions', () => {
    expect(summarizePerformance(clients)).toEqual({
      clients: 4,
      sessions: 40,
      averageRate: (0.5 + 0.95 + 0.8) / 3,
      withoutSessions: 1,
    });
    expect(averageCompletion([])).toBeNull();
    expect(averageCompletion(toClientPerformances([row(1, 'A', 0, 0)]))).toBeNull();
  });

  it('sorts by completion and keeps clients without sessions last in both directions', () => {
    const names = (key: Parameters<typeof sortClientPerformances>[1], dir: 'asc' | 'desc') =>
      sortClientPerformances(clients, key, dir).map((client) => client.clientName);

    expect(names('completionRate', 'desc')).toEqual([
      'Laura Pérez',
      'Carlos Ruiz',
      'Marta Gil',
      'Pedro Sanz',
    ]);
    expect(names('completionRate', 'asc')).toEqual([
      'Marta Gil',
      'Carlos Ruiz',
      'Laura Pérez',
      'Pedro Sanz',
    ]);
    expect(names('clientName', 'asc')).toEqual([
      'Carlos Ruiz',
      'Laura Pérez',
      'Marta Gil',
      'Pedro Sanz',
    ]);
    // Ties on sessions fall back to the name.
    expect(names('sessionCount', 'desc')).toEqual([
      'Laura Pérez',
      'Carlos Ruiz',
      'Marta Gil',
      'Pedro Sanz',
    ]);
  });

  it('draws only clients with sessions in the comparison, highest first', () => {
    expect(comparisonClients(clients).map((client) => client.clientName)).toEqual([
      'Laura Pérez',
      'Carlos Ruiz',
      'Marta Gil',
    ]);
  });

  it('builds PDF rows in the given order', () => {
    const sorted = sortClientPerformances(clients, 'completionRate', 'desc');

    expect(toPdfRows(sorted, 'Sin sesiones')).toEqual([
      {
        client: 'Laura Pérez',
        sessions: 20,
        completed: 19,
        completion: expect.stringMatching(/^95\s%$/),
      },
      {
        client: 'Carlos Ruiz',
        sessions: 10,
        completed: 8,
        completion: expect.stringMatching(/^80\s%$/),
      },
      {
        client: 'Marta Gil',
        sessions: 10,
        completed: 5,
        completion: expect.stringMatching(/^50\s%$/),
      },
      { client: 'Pedro Sanz', sessions: 0, completed: 0, completion: 'Sin sesiones' },
    ]);
  });

  it('colors completion: success from 80 %, warning from 50 %, error below', () => {
    expect(getRoutineCompletionTone(0.95)).toBe('success');
    expect(getRoutineCompletionTone(0.8)).toBe('success');
    expect(getRoutineCompletionTone(0.79)).toBe('warning');
    expect(getRoutineCompletionTone(0.5)).toBe('warning');
    expect(getRoutineCompletionTone(0.49)).toBe('error');
  });
});
