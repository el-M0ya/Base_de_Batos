import { DataTable } from '../../shared/components/DataTable/DataTable';
import { actionsColumn } from '../../shared/components/DataTable/actionsColumn';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { messages } from '../../shared/i18n/messages';
import type { TrainingProgram } from './api/types';

const t = messages.trainingPrograms;

/** Props for the training-program table. */
export interface TrainingProgramTableProps {
  /** Programs to display. */
  data: readonly TrainingProgram[];
  /** Whether the catalog request is in progress. */
  isLoading?: boolean;
  /** Opens the edit form. */
  onEdit: (program: TrainingProgram) => void;
  /** Starts the delete flow. */
  onDelete: (program: TrainingProgram) => void;
}

/**
 * DataTable wrapper for training programs.
 *
 * @remarks
 * Keeping this adapter feature-local allows the official E3-04 table to
 * replace the temporary shared component without changing the page.
 */
export function TrainingProgramTable({
  data,
  isLoading = false,
  onEdit,
  onDelete,
}: TrainingProgramTableProps) {
  const columns: ColumnDef<TrainingProgram>[] = [
    { accessor: 'name', header: messages.common.columns.name },
    { accessor: 'objective', header: t.table.objective },
    {
      accessor: 'muscleGroupIds',
      header: t.table.muscleGroups,
      format: (value) => t.table.configuredCount(Array.isArray(value) ? value.length : 0),
    },
    actionsColumn({ onEdit, onDelete }),
  ];

  return (
    <DataTable columns={columns} data={[...data]} loading={isLoading} ariaLabel={t.tableLabel} />
  );
}
