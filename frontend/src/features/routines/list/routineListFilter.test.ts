import { describe, expect, it } from 'vitest';
import type { RoutineSummary } from '../../../shared/types/routine';
import { countRoutinesByStatus, routinesOfProgram, visibleRoutines } from './routineListFilter';

function routine(
  id: number,
  idWorkoutProgram: number,
  creationDate: string,
  status: RoutineSummary['status'],
): RoutineSummary {
  return {
    id,
    name: `Rutina demo ${id}`,
    idWorkoutProgram,
    idTrainerCreator: 4,
    creationDate,
    status,
  };
}

const routines = [
  routine(1, 7, '2025-11-10', 'APPROVED'),
  routine(2, 12, '2025-11-15', 'PENDING_REVIEW'),
  routine(3, 7, '2025-11-15', 'APPROVED'),
  routine(4, 12, '2025-11-01', 'REJECTED'),
];

describe('routine list filter', () => {
  it('keeps every routine without a program and only that program with one', () => {
    expect(routinesOfProgram(routines, '')).toHaveLength(4);
    expect(routinesOfProgram(routines, '12').map((item) => item.id)).toEqual([2, 4]);
  });

  it('counts routines per status', () => {
    expect(countRoutinesByStatus(routines)).toEqual({
      DRAFT: 0,
      PENDING_REVIEW: 1,
      APPROVED: 2,
      REJECTED: 1,
      REPLACED: 0,
    });
  });

  it('filters by status and shows the newest first', () => {
    expect(visibleRoutines(routines, 'ALL').map((item) => item.id)).toEqual([3, 2, 1, 4]);
    expect(visibleRoutines(routines, 'APPROVED').map((item) => item.id)).toEqual([3, 1]);
  });
});
