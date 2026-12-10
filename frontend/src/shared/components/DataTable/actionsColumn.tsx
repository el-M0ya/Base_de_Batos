import { messages } from '../../i18n/messages';
import { RowActions } from '../actions/RowActions';
import type { ColumnDef } from './columns';

/** Options of the actions column. */
export interface ActionsColumnOptions<T> {
  /** Opens the edit form for a row. */
  onEdit: (row: T) => void;
  /** Asks to confirm a row's deletion. */
  onDelete: (row: T) => void;
}

/**
 * Last column of an administration table: a "⋯" menu with Editar and Eliminar.
 *
 * @remarks
 * Replaces `DataTable`'s `onEdit`/`onDelete` buttons where a record can be
 * both edited and deleted. The header is hidden (the "⋯" explains itself;
 * screen readers still hear "Acciones") and the column is never sorted or
 * exported. Each menu is named after the row ("Acciones de Pecho").
 *
 * @example
 * ```tsx
 * const columns = [nameColumn, actionsColumn({ onEdit: openEdit, onDelete: askDelete })];
 * ```
 *
 * @param options - What Editar and Eliminar do.
 * @returns The column definition.
 */
export function actionsColumn<T extends { id: string; name: string }>({
  onEdit,
  onDelete,
}: ActionsColumnOptions<T>): ColumnDef<T> {
  return {
    // `id` is never shown as its own column, so it is a free key for this one.
    accessor: 'id',
    header: messages.dataTable.actions,
    sortable: false,
    exportable: false,
    hideHeader: true,
    render: (row) => (
      <RowActions
        label={messages.common.rowActions(row.name)}
        onEdit={() => onEdit(row)}
        onDelete={() => onDelete(row)}
      />
    ),
  };
}
