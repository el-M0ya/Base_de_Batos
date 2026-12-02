import { ClipboardCheck } from 'lucide-react';
import { Button } from '../../shared/components/Button';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import { AdjustmentResultDetail } from './AdjustmentResultDetail';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';
import type { AdjustmentRequest } from './types';
import styles from './AdjustmentRequestTable.module.css';

const t = messages.adjustments.table;

/**
 * Who is looking at the table.
 *
 * @remarks
 * A client sees which trainer handles each request; a trainer sees which
 * client made it.
 */
export type AdjustmentTablePerspective = 'client' | 'trainer';

/** Props of the adjustment request table. */
export interface AdjustmentRequestTableProps {
  /** Requests to display. */
  requests: readonly AdjustmentRequest[];
  /** Accessible name of the table. */
  ariaLabel: string;
  /** Decides whether the counterpart column shows the trainer or the client. */
  perspective: AdjustmentTablePerspective;
  /** Opens the resolution form; when omitted there is no actions column. */
  onResolve?: ((request: AdjustmentRequest) => void) | undefined;
  /** Whether a row shows the resolve button. Defaults to every row. */
  canResolve?: ((request: AdjustmentRequest) => boolean) | undefined;
}

/**
 * Sortable table of adjustment requests with their status and result.
 *
 * @remarks
 * Adapts the feature model to the shared `DataTable`, which brings column
 * sorting (RF-45). Columns that render a component without a meaningful
 * sort value (result, actions) are not sortable.
 *
 * @param props - Table properties.
 */
export function AdjustmentRequestTable({
  requests,
  ariaLabel,
  perspective,
  onResolve,
  canResolve,
}: AdjustmentRequestTableProps) {
  const counterpartColumn: ColumnDef<AdjustmentRequest> =
    perspective === 'client'
      ? { accessor: 'trainerName', header: t.trainer }
      : { accessor: 'clientName', header: t.client };

  const columns: ColumnDef<AdjustmentRequest>[] = [
    // The trainer reads the client first, as in the mockup; the client reads the routine first.
    ...(perspective === 'trainer' ? [counterpartColumn] : []),
    { accessor: 'routineName', header: t.routine },
    {
      accessor: 'reason',
      header: t.reason,
      render: (request) => <span className={styles.reason}>{request.reason}</span>,
    },
    ...(perspective === 'client' ? [counterpartColumn] : []),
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

  if (onResolve !== undefined) {
    columns.push({
      accessor: 'id',
      header: t.actions,
      sortable: false,
      exportable: false,
      render: (request) =>
        canResolve?.(request) === false ? null : (
          <Button
            variant="secondary"
            onClick={() => onResolve(request)}
            aria-label={messages.adjustments.trainer.resolveRow(request.clientName)}
            icon={<ClipboardCheck size={16} aria-hidden="true" />}
          >
            {messages.adjustments.trainer.resolveButton}
          </Button>
        ),
    });
  }

  return <DataTable columns={columns} data={[...requests]} ariaLabel={ariaLabel} />;
}
