import { describe, expect, it } from 'vitest';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import type { TrainingProgram } from './api/types';
import { programMuscleGroups } from './programMuscleGroups';

const catalog: MuscleGroup[] = [
  { id: 'group-1', name: 'Pecho', description: '' },
  { id: 'group-2', name: 'Espalda', description: '' },
  { id: 'group-3', name: 'Piernas', description: '' },
];

/** A program covering the given groups. */
function program(muscleGroupIds: string[], extra: Partial<TrainingProgram> = {}): TrainingProgram {
  return { id: 'program-1', name: 'Fuerza', objective: 'Fuerza', muscleGroupIds, ...extra };
}

describe('programMuscleGroups', () => {
  it("names the program's groups from the catalog, sorted A–Z", () => {
    expect(programMuscleGroups(program(['group-1', 'group-2']), catalog)).toEqual([
      { id: 'group-2', name: 'Espalda' },
      { id: 'group-1', name: 'Pecho' },
    ]);
  });

  it('uses the names the API sends with the program when the catalog lacks them', () => {
    const withGroups = program(['group-9'], {
      muscleGroups: [{ id: 'group-9', name: 'Hombros', description: '' }],
    });

    expect(programMuscleGroups(withGroups, [])).toEqual([{ id: 'group-9', name: 'Hombros' }]);
  });

  it('returns null when any group has no name, so the card shows the count', () => {
    expect(programMuscleGroups(program(['group-1', 'group-404']), catalog)).toBeNull();
    expect(programMuscleGroups(program(['group-1']), [])).toBeNull();
  });

  it('returns an empty list for a program without groups', () => {
    expect(programMuscleGroups(program([]), catalog)).toEqual([]);
  });
});
