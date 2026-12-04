import { Pencil, Trash2 } from 'lucide-react';
import { ActionsMenu } from '../../../shared/components/ActionsMenu';
import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { TrainerAuthorization } from '../api/types';
import { PermissionChips } from './PermissionChips';
import styles from './AuthorizationTable.module.css';

const t = messages.programAccess.authorizations;

/** Props of the authorization table. */
export interface AuthorizationTableProps {
  /** Authorizations to display. */
  authorizations: readonly TrainerAuthorization[];
  /** Opens the edit form of an authorization. */
  onEdit: (authorization: TrainerAuthorization) => void;
  /** Asks to confirm the deletion of an authorization. */
  onDelete: (authorization: TrainerAuthorization) => void;
}

/** Writes the validity period, e.g. "1 sept 2026 – 31 ago 2027" or "Desde 1 sept 2026". */
function validityText({ startDate, endDate }: TrainerAuthorization): string {
  const start = formatDate(startDate);
  return endDate === null
    ? t.validity.openEnded(start)
    : t.validity.range(start, formatDate(endDate));
}

/**
 * Sortable table of trainer authorizations.
 *
 * @remarks
 * A simplified version of the prototype: permissions are chips in one column
 * and both dates share the "Vigencia" column, so the table fits without
 * wrapping. Editing and deleting are grouped in a "⋯" menu per row to keep
 * the table quiet. Vigencia sorts by start date.
 *
 * @param props - Table properties.
 */
export function AuthorizationTable({ authorizations, onEdit, onDelete }: AuthorizationTableProps) {
  const columns: ColumnDef<TrainerAuthorization>[] = [
    { accessor: 'trainerName', header: t.columns.trainer },
    { accessor: 'programName', header: t.columns.program },
    {
      accessor: 'scope',
      header: t.columns.permissions,
      sortable: false,
      render: (authorization) => <PermissionChips scope={authorization.scope} />,
    },
    {
      accessor: 'startDate',
      header: t.columns.validity,
      render: (authorization) => (
        <span className={styles.validity}>{validityText(authorization)}</span>
      ),
    },
    {
      // Any unused key works: the column only renders the menu.
      accessor: 'trainerId',
      header: messages.dataTable.actions,
      sortable: false,
      exportable: false,
      // The "⋯" explains itself; screen readers still hear "Acciones".
      hideHeader: true,
      render: (authorization) => (
        <ActionsMenu
          label={t.actionsLabel(authorization.trainerName, authorization.programName)}
          items={[
            {
              label: messages.common.edit,
              icon: <Pencil size={16} />,
              onSelect: () => onEdit(authorization),
            },
            {
              label: messages.common.delete,
              icon: <Trash2 size={16} />,
              onSelect: () => onDelete(authorization),
              tone: 'danger',
            },
          ]}
        />
      ),
    },
  ];

  return <DataTable columns={columns} data={[...authorizations]} ariaLabel={t.tableLabel} />;
}
