import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import { AdjustmentResultDetail } from './AdjustmentResultDetail';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';
import type { AdjustmentRequest } from './types';
import styles from './AdjustmentRequestTable.module.css';

const t = messages.adjustments.table;

/** Props of the adjustment request table. */
export interface AdjustmentRequestTableProps {
  /** Requests to display. */
  requests: readonly AdjustmentRequest[];
  /** Accessible name of the table. */
  ariaLabel: string;
}

/**
 * Sortable table of adjustment requests with their status and result.
 *
 * @remarks
 * Adapts the feature model to the shared `DataTable`, which brings column
 * sorting (RF-45). The result column renders a component, so it is not
 * sortable.
 *
 * @param props - Table properties.
 */
export function AdjustmentRequestTable({ requests, ariaLabel }: AdjustmentRequestTableProps) {
  const columns: ColumnDef<AdjustmentRequest>[] = [
    { accessor: 'routineName', header: t.routine },
    {
      accessor: 'reason',
      header: t.reason,
      render: (request) => <span className={styles.reason}>{request.reason}</span>,
    },
    { accessor: 'trainerName', header: t.trainer },
    {
      accessor: 'status',
      header: t.status,
      render: (request) => <AdjustmentStatusBadge status={request.status} />,
    },
    {
      accessor: 'requestDate',
      header: t.requestDate,
      render: (request) => formatDate(request.requestDate),
    },
    {
      accessor: 'result',
      header: t.result,
      sortable: false,
      render: (request) => <AdjustmentResultDetail request={request} />,
    },
  ];

  return <DataTable columns={columns} data={[...requests]} ariaLabel={ariaLabel} />;
}
