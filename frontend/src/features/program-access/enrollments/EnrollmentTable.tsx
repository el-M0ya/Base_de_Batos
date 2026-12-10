import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { ClientEnrollment } from '../api/types';
import styles from './EnrollmentTable.module.css';

const t = messages.programAccess.enrollments;

/** Props of the enrollment table. */
export interface EnrollmentTableProps {
  /** Enrollments of the selected client. */
  enrollments: readonly ClientEnrollment[];
}

/**
 * Sortable table of one client's enrollments.
 *
 * @remarks
 * Read-only: the backend has no endpoints to change or remove an enrollment,
 * so the rows offer no actions.
 *
 * @param props - Table properties.
 */
export function EnrollmentTable({ enrollments }: EnrollmentTableProps) {
  const columns: ColumnDef<ClientEnrollment>[] = [
    {
      accessor: 'programName',
      header: t.columns.program,
      render: (enrollment) => (
        <span className={styles.program}>
          <ProgramIcon size="small" />
          {enrollment.programName}
        </span>
      ),
    },
    {
      accessor: 'enrollmentDate',
      header: t.columns.enrollmentDate,
      render: (enrollment) => (
        <span className={styles.date}>{formatDate(enrollment.enrollmentDate)}</span>
      ),
    },
  ];

  return <DataTable columns={columns} data={[...enrollments]} ariaLabel={t.tableLabel} />;
}
