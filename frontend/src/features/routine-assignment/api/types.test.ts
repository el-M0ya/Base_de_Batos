import { describe, expect, it } from 'vitest';
import { withRoutines, type AssignableRoutine, type ClientAssignment } from './types';

const routine: AssignableRoutine = {
  id: '1001',
  name: 'Rutina demo 1001',
  programId: '11',
  programName: 'Fuerza',
  creatorName: 'Marcos García',
  creationDate: '2026-11-25',
  status: 'APPROVED',
  totalExercises: 8,
  intensity: 'MEDIUM',
  distribution: { strength: 50, cardio: 30, flexibility: 20 },
};

const assignments: ClientAssignment[] = [
  { id: '2', routineId: '1001', startDate: '2026-11-25', endDate: null },
  { id: '1', routineId: '777', startDate: '2026-11-20', endDate: '2027-01-20' },
];

describe('withRoutines', () => {
  it('joins each assignment with its routine and keeps the order', () => {
    const rows = withRoutines(assignments, [routine]);

    expect(rows.map((row) => row.id)).toEqual(['2', '1']);
    expect(rows[0]?.routine).toEqual(routine);
  });

  it('leaves the routine undefined when it is not in the list', () => {
    expect(withRoutines(assignments, [routine])[1]?.routine).toBeUndefined();
  });
});
