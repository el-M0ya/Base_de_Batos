import type { ReactNode } from 'react';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef, SortDirection } from '../../shared/components/DataTable/columns';
import { ExerciseTypeLabel } from '../../shared/components/badges/ExerciseTypeLabel';
import { IntensityLabel } from '../../shared/components/badges/IntensityLabel';
import { useAuth } from '../../shared/auth/useAuth';
import { messages } from '../../shared/i18n/messages';
import { exerciseColumns } from './exerciseColumns';
import type { Exercise } from './api/types';
import styles from './ExerciseTable.module.css';

const t = messages.exercises;

/** Screen-only drawing of some cells; the PDF export keeps the plain text of `exerciseColumns`. */
const SCREEN_CELLS: Partial<Record<keyof Exercise, (exercise: Exercise) => ReactNode>> = {
  // Colored dot and name, as in Generar rutina.
  exerciseType: (exercise) => <ExerciseTypeLabel type={exercise.exerciseType} />,
  // Reuse the same low/medium/high color mapping as the reports.
  intensity: (exercise) => <IntensityLabel intensity={exercise.intensity} />,
  // Secondary information in subtle gray, like the dates of the other tables.
  registrationDate: (exercise) => (
    <span className={styles.date}>{exercise.registrationDate ?? messages.common.emptyValue}</span>
  ),
};

/** Columns on screen: the shared ones, with the cells above drawn their own way. */
const screenColumns: ColumnDef<Exercise>[] = exerciseColumns.map((column) => {
  const render = SCREEN_CELLS[column.accessor];
  return render === undefined ? column : { ...column, render };
});

/** Props for the exercise catalog table. */
export interface ExerciseTableProps {
  /** Exercises to display. */
  exercises: Exercise[];
  /** Shows the shared table loading state. */
  loading?: boolean;
  /** Handles a permitted exercise reclassification request. */
  onReclassify: (exercise: Exercise) => void;
  /** Notifies the active sort, so the page can export rows in the same order. */
  onSortChange?: (accessor: keyof Exercise | null, direction: SortDirection) => void;
}

/**
 * Displays exercises and exposes reclassification only to their creating trainer.
 */
export function ExerciseTable({
  exercises,
  loading = false,
  onReclassify,
  onSortChange,
}: ExerciseTableProps) {
  const { user } = useAuth();

  const canEdit = (exercise: Exercise) =>
    user?.role === 'trainer' && String(exercise.trainerId) === String(user.id);

  return (
    <DataTable
      columns={screenColumns}
      data={exercises}
      loading={loading}
      onSortChange={onSortChange}
      onEdit={onReclassify}
      canEdit={canEdit}
      ariaLabel={t.tableLabel}
    />
  );
}
