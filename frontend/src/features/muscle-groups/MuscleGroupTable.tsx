import { DataTable } from '../../shared/components/DataTable/DataTable';
import { actionsColumn } from '../../shared/components/DataTable/actionsColumn';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { messages } from '../../shared/i18n/messages';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import styles from './MuscleGroupTable.module.css';

const t = messages.muscleGroups;

/** Writes a stored date as "15 ene 2026", or "—" when there is none. */
function dateText(value: string | undefined): string {
  return value === undefined
    ? messages.common.emptyValue
    : new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(value));
}

/** Props for the muscle-group table. */
export interface MuscleGroupTableProps {
  /** Records to display. */
  data: readonly MuscleGroup[];
  /** Whether the catalog request is in progress. */
  isLoading?: boolean;
  /** Opens the edit form for a record. */
  onEdit: (group: MuscleGroup) => void;
  /** Starts the delete flow for a record. */
  onDelete: (group: MuscleGroup) => void;
}

/**
 * Catalog table for muscle groups.
 *
 * @remarks
 * This feature-specific wrapper keeps the shared DataTable contract out of
 * the page and makes a future E3-04 table replacement local to this module.
 */
export function MuscleGroupTable({
  data,
  isLoading = false,
  onEdit,
  onDelete,
}: MuscleGroupTableProps) {
  const columns: ColumnDef<MuscleGroup>[] = [
    { accessor: 'name', header: messages.common.columns.name },
    { accessor: 'description', header: t.table.description },
    {
      accessor: 'createdAt',
      header: t.table.created,
      // Secondary information in subtle gray, like the dates of the other tables.
      render: (group) => <span className={styles.date}>{dateText(group.createdAt)}</span>,
    },
    actionsColumn({ onEdit, onDelete }),
  ];

  return (
    <DataTable columns={columns} data={[...data]} loading={isLoading} ariaLabel={t.tableLabel} />
  );
}
