import { ClipboardCheck, Eye } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';
import type { AdjustmentPerspective, AdjustmentRequest } from '../api/types';
import styles from './AdjustmentRequestTable.module.css';

const t = messages.adjustments.table;

/** Props of the adjustment request table. */
export interface AdjustmentRequestTableProps {
  /** Requests to display. */
  requests: readonly AdjustmentRequest[];
  /** Accessible name of the table. */
  ariaLabel: string;
  /** Decides whether the counterpart column shows the trainer or the client. */
  perspective: AdjustmentPerspective;
  /** Opens the read-only detail (reason and result) of a request. */
  onView: (request: AdjustmentRequest) => void;
  /** Opens the resolution form; when omitted no row offers "Resolver". */
  onResolve?: ((request: AdjustmentRequest) => void) | undefined;
  /** Whether a row offers "Resolver" instead of "Ver detalle". Defaults to every row. */
  canResolve?: ((request: AdjustmentRequest) => boolean) | undefined;
}

/**
 * Short, sortable table of adjustment requests.
 *
 * @remarks
 * Shows only what is needed to pick a request: counterpart, routine, status
 * and date. The reason and the result open in a dialog through the row
 * action, which keeps the table calm. Adapts the feature model to the shared
 * `DataTable`, which brings column sorting (RF-45).
 *
 * @param props - Table properties.
 */
export function AdjustmentRequestTable({
  requests,
  ariaLabel,
  perspective,
  onView,
  onResolve,
  canResolve,
}: AdjustmentRequestTableProps) {
  const counterpartColumn: ColumnDef<AdjustmentRequest> =
    perspective === 'client'
      ? { accessor: 'trainerName', header: t.trainer }
      : { accessor: 'clientName', header: t.client };

  /** One action per row: "Resolver" when the trainer can resolve it, otherwise "Ver detalle". */
  function renderAction(request: AdjustmentRequest) {
    if (onResolve !== undefined && canResolve?.(request) !== false) {
      return (
        <Button
          variant="secondary"
          onClick={() => onResolve(request)}
          aria-label={messages.adjustments.trainer.resolveRow(request.clientName)}
          icon={<ClipboardCheck size={16} aria-hidden="true" />}
        >
          {messages.adjustments.trainer.resolveButton}
        </Button>
      );
    }
    const subject = perspective === 'trainer' ? request.clientName : request.routineName;
    return (
      <Button
        variant="ghost"
        onClick={() => onView(request)}
        aria-label={t.viewRow(subject)}
        icon={<Eye size={16} aria-hidden="true" />}
      >
        {t.viewButton}
      </Button>
    );
  }

  const columns: ColumnDef<AdjustmentRequest>[] = [
    // The trainer reads the client first, as in the mockup; the client reads the routine first.
    ...(perspective === 'trainer' ? [counterpartColumn] : []),
    { accessor: 'routineName', header: t.routine },
    ...(perspective === 'client' ? [counterpartColumn] : []),
    {
      accessor: 'status',
      header: t.status,
      render: (request) => <AdjustmentStatusBadge status={request.status} />,
    },
    {
      accessor: 'requestDate',
      header: t.requestDate,
      // Secondary information: the same subtle gray as the result's metadata.
      render: (request) => <span className={styles.date}>{formatDate(request.requestDate)}</span>,
    },
    {
      accessor: 'id',
      header: t.actions,
      sortable: false,
      exportable: false,
      render: renderAction,
    },
  ];

  return <DataTable columns={columns} data={[...requests]} ariaLabel={ariaLabel} />;
}
