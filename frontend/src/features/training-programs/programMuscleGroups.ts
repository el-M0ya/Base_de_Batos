import type { BadgeListItem } from '../../shared/components/badges/BadgeList';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';
import type { TrainingProgram } from './api/types';

/**
 * The muscle groups a program covers, by name and sorted A–Z, for its chips.
 *
 * @remarks
 * Names come from the muscle-group catalog the screen already loads for its
 * form, and from the program's own expanded `muscleGroups` when the API sends
 * them. If any id has no name (the catalog is still loading or failed), it
 * returns `null` so the card shows the count instead of an incomplete list.
 *
 * @param program - Program whose groups are shown.
 * @param catalog - Every muscle group known to the screen.
 * @returns One chip item per group, or `null` when a name is missing.
 */
export function programMuscleGroups(
  program: TrainingProgram,
  catalog: readonly MuscleGroup[],
): BadgeListItem[] | null {
  const names = new Map<string, string>();
  for (const group of [...(program.muscleGroups ?? []), ...catalog]) {
    names.set(group.id, group.name);
  }

  const items: BadgeListItem[] = [];
  for (const id of program.muscleGroupIds) {
    const name = names.get(id);
    if (name === undefined) return null;
    items.push({ id, name });
  }
  return sortAlphabetically(items, (item) => item.name);
}
