import { describe, expect, it } from 'vitest';
import type { RoutineStatus, RoutineSummary } from '../../../shared/types/routine';
import { countRoutines, newestRoutines } from './routineCounts';

function routine(id: number, status: RoutineStatus, creationDate: string): RoutineSummary {
  return {
    id,
    name: `Rutina ${id}`,
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate,
    status,
  };
}

const routines = [
  routine(1, 'APPROVED', '2026-12-01'),
  routine(2, 'PENDING_REVIEW', '2026-12-10'),
  routine(3, 'REJECTED', '2026-12-05'),
  routine(4, 'APPROVED', '2026-12-12'),
  routine(5, 'DRAFT', '2026-12-14'),
  routine(6, 'REPLACED', '2026-11-20'),
];

describe('countRoutines', () => {
  it('cuenta pendientes, aprobadas y rechazadas, sin borradores ni reemplazadas', () => {
    expect(countRoutines(routines)).toEqual({ pending: 1, approved: 2, rejected: 1 });
  });

  it('sin rutinas todo es cero', () => {
    expect(countRoutines([])).toEqual({ pending: 0, approved: 0, rejected: 0 });
  });
});

describe('newestRoutines', () => {
  it('ordena de la más nueva a la más antigua y corta al límite', () => {
    expect(newestRoutines(routines, 3).map((item) => item.id)).toEqual([5, 4, 2]);
  });

  it('no cambia la lista original', () => {
    newestRoutines(routines, 2);
    expect(routines[0]?.id).toBe(1);
  });
});
