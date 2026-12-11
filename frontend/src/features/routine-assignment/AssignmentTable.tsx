import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { ProgramIcon } from '../../shared/components/identity/ProgramIcon';
import { RoutineStatusBadge } from '../../shared/components/badges/RoutineStatusBadge';
import { messages } from '../../shared/i18n/messages';
import type { RoutineStatus } from '../../shared/types/routine';
import type { AssignmentRow } from './api/types';
import { validityText } from './components/validityText';
import styles from './AssignmentTable.module.css';

const t = messages.routineAssignment;

/**
 * One table row, flattened so every column sorts by a plain value.
 *
 * @remarks
 * Empty strings stand for routine data that could not be loaded; `DataTable`
 * sorts empty values last.
 */
interface TableRow {
  id: string;
  routineId: string;
  programName: string;
  /** Status label, so the column sorts alphabetically as it reads. */
  statusLabel: string;
  status: RoutineStatus | undefined;
  startDate: string;
  endDate: string | null;
}

/** Flattens an assignment row for the table. */
function toTableRow({ id, routineId, routine, startDate, endDate }: AssignmentRow): TableRow {
  return {
    id,
    routineId,
    programName: routine?.programName ?? '',
    statusLabel: routine === undefined ? '' : messages.routineList.status[routine.status],
    status: routine?.status,
    startDate,
    endDate,
  };
}

/** Props of the assignment table. */
export interface AssignmentTableProps {
  /** Active assignments of the selected client. */
  assignments: readonly AssignmentRow[];
}

/**
 * Sortable table of one client's active assignments.
 *
 * @remarks
 * Read-only: the backend has no endpoints to change or close an assignment,
 * so the rows offer no actions. The caption carries the count, as the
 * prototype's "Asignaciones vigentes (n)" heading.
 *
 * @param props - Table properties.
 */
export function AssignmentTable({ assignments }: AssignmentTableProps) {
  const columns: ColumnDef<TableRow>[] = [
    {
      accessor: 'routineId',
      header: t.columns.routine,
      render: (row) => <span className={styles.routine}>{t.routineLabel(row.routineId)}</span>,
    },
    {
      accessor: 'programName',
      header: t.columns.program,
      render: (row) =>
        row.programName === '' ? (
          messages.common.emptyValue
        ) : (
          <span className={styles.program}>
            <ProgramIcon size="small" />
            {row.programName}
          </span>
        ),
    },
    {
      accessor: 'statusLabel',
      header: t.columns.status,
      render: (row) =>
        row.status === undefined ? (
          messages.common.emptyValue
        ) : (
          <RoutineStatusBadge status={row.status} />
        ),
    },
    {
      accessor: 'startDate',
      header: t.columns.validity,
      render: (row) => (
        <span className={styles.date}>{validityText(row.startDate, row.endDate)}</span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={assignments.map(toTableRow)}
      ariaLabel={t.tableLabel}
      caption={t.heading(assignments.length)}
    />
  );
}
