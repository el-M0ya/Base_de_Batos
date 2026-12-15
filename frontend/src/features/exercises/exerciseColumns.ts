import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { intensityName } from '../../shared/i18n/intensityName';
import { exerciseTypeName } from '../../shared/i18n/exerciseTypeName';
import { messages } from '../../shared/i18n/messages';
import type { Exercise } from '../../shared/types/exercise';

const t = messages.exercises;

/**
 * Columns of the exercise PDF export, with plain-text formatting. The screen
 * shows the same data as cards (`ExerciseCardList`).
 */
export const exerciseColumns: ColumnDef<Exercise>[] = [
  { accessor: 'name', header: messages.common.columns.name },
  { accessor: 'muscleGroupName', header: t.table.muscleGroup },
  // "Fuerza" instead of "fuerza"; the cards add the colored dot (ExerciseTypeLabel).
  {
    accessor: 'exerciseType',
    header: t.table.type,
    format: (value) => exerciseTypeName(String(value ?? '')),
  },
  {
    accessor: 'intensity',
    header: t.table.intensity,
    format: (value) => intensityName(typeof value === 'string' ? value : null),
  },
  { accessor: 'trainerId', header: t.table.creator },
  {
    accessor: 'registrationDate',
    header: t.table.registrationDate,
    format: (value) => value ?? messages.common.emptyValue,
  },
];
