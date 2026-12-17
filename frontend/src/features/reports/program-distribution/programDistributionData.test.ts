import { describe, expect, it } from 'vitest';
import type { ProgramDistributionRow } from '../api/types';
import {
  MAX_SELECTED_PROGRAMS,
  addProgram,
  barPercent,
  defaultSelection,
  removeProgram,
  sortPrograms,
  toPdfRows,
  toProgramDistributions,
  visibleMuscleGroups,
} from './programDistributionData';

function row(overrides: Partial<ProgramDistributionRow>): ProgramDistributionRow {
  return {
    programId: 1,
    programName: 'Fuerza',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'HIGH',
    exerciseCount: 4,
    routineCount: 2,
    programRoutineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
    ...overrides,
  };
}

const rows = [
  row({}),
  row({ intensityLevel: 'MEDIUM', exerciseCount: 3 }),
  row({ muscleGroupId: 2, muscleGroupName: 'Espalda', intensityLevel: 'medio', exerciseCount: 9 }),
  row({
    programId: 2,
    programName: 'Acondicionamiento',
    muscleGroupId: null,
    muscleGroupName: null,
    intensityLevel: null,
    exerciseCount: 0,
    routineCount: 0,
    programRoutineCount: 0,
  }),
];

describe('toProgramDistributions', () => {
  it('groups the rows by program, sorted by name', () => {
    const [empty, strength] = toProgramDistributions(rows);

    expect(empty).toMatchObject({
      programName: 'Acondicionamiento',
      routineCount: 0,
      exerciseCount: 0,
      muscleGroups: [],
    });
    expect(strength).toMatchObject({
      programName: 'Fuerza',
      // From programRoutineCount: adding routineCount would give 6.
      routineCount: 2,
      exerciseCount: 16,
      byIntensity: { HIGH: 4, MEDIUM: 12, LOW: 0 },
      balanceCriteriaMet: null,
    });
    expect(strength?.muscleGroups).toEqual([
      { id: 2, name: 'Espalda', exerciseCount: 9 },
      { id: 1, name: 'Piernas', exerciseCount: 7 },
    ]);
  });
});

describe('program selection', () => {
  const programs = toProgramDistributions([
    ...rows,
    row({ programId: 3, programName: 'Movilidad', programRoutineCount: 1 }),
  ]);

  it('preselects two programs with approved routines', () => {
    expect(defaultSelection(programs)).toEqual([1, 3]);
  });

  it('falls back to the first programs by name when fewer have routines', () => {
    expect(defaultSelection(programs.slice(0, 2))).toEqual([2, 1]);
  });

  it('adds without duplicates and up to the limit, and removes', () => {
    expect(addProgram([1], 1)).toEqual([1]);
    expect(addProgram([1], 2)).toEqual([1, 2]);
    const full = Array.from({ length: MAX_SELECTED_PROGRAMS }, (_, index) => index + 1);
    expect(addProgram(full, 99)).toEqual(full);
    expect(removeProgram([1, 2, 3], 2)).toEqual([1, 3]);
  });
});

describe('sortPrograms', () => {
  const programs = toProgramDistributions([
    row({ programId: 1, programName: 'B', programRoutineCount: 2, exerciseCount: 1 }),
    row({ programId: 2, programName: 'A', programRoutineCount: 2, exerciseCount: 5 }),
    row({ programId: 3, programName: 'C', programRoutineCount: 7, exerciseCount: 3 }),
  ]);
  const names = (key: Parameters<typeof sortPrograms>[1], direction: 'asc' | 'desc') =>
    sortPrograms(programs, key, direction).map((program) => program.programName);

  it('sorts by name, approved routines or exercises, ties by name', () => {
    expect(names('programName', 'desc')).toEqual(['C', 'B', 'A']);
    expect(names('routineCount', 'desc')).toEqual(['C', 'A', 'B']);
    expect(names('exerciseCount', 'asc')).toEqual(['B', 'C', 'A']);
  });
});

describe('muscle-group bars', () => {
  const groups = Array.from({ length: 7 }, (_, index) => ({
    id: index,
    name: `G${index}`,
    exerciseCount: 10 - index,
  }));

  it('shows five groups and counts the rest', () => {
    const { visible, hidden } = visibleMuscleGroups(groups);
    expect(visible).toHaveLength(5);
    expect(hidden).toBe(2);
  });

  it('measures each bar against the most used group', () => {
    expect(barPercent(5, groups)).toBe(50);
    expect(barPercent(0, [])).toBe(0);
  });
});

describe('toPdfRows', () => {
  it('lists the rows of the compared programs, with one line for a program without routines', () => {
    const programs = toProgramDistributions(rows);
    const labels = { noRoutines: 'Sin rutinas', intensity: (value: string | null) => value ?? '—' };

    expect(toPdfRows(rows, programs, labels)).toEqual([
      {
        program: 'Acondicionamiento',
        muscleGroup: 'Sin rutinas',
        intensity: '—',
        exercises: 0,
        routines: 0,
      },
      { program: 'Fuerza', muscleGroup: 'Espalda', intensity: 'medio', exercises: 9, routines: 2 },
      { program: 'Fuerza', muscleGroup: 'Piernas', intensity: 'HIGH', exercises: 4, routines: 2 },
      { program: 'Fuerza', muscleGroup: 'Piernas', intensity: 'MEDIUM', exercises: 3, routines: 2 },
    ]);
  });
});
