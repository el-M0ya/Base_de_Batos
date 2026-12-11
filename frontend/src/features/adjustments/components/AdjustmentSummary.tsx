import { CircleCheck, ClipboardList, Hourglass } from 'lucide-react';
import { SummaryCard, SummaryCards } from '../../../shared/components/dashboard/SummaryCards';
import { messages } from '../../../shared/i18n/messages';
import { isOpenAdjustmentStatus, type AdjustmentRequest } from '../api/types';

const t = messages.adjustments.summary;

/** Props of the summary cards. */
export interface AdjustmentSummaryProps {
  /** Requests to count. */
  requests: readonly AdjustmentRequest[];
}

/**
 * Three cards: total, pending and resolved requests.
 *
 * @remarks
 * Used by both the client and the trainer screens. "Pendientes" counts every
 * open request (pending or in progress): for the reader both mean "not
 * answered yet". Cancelled requests only count in the total.
 *
 * @param props - Summary properties.
 */
export function AdjustmentSummary({ requests }: AdjustmentSummaryProps) {
  const open = requests.filter((request) => isOpenAdjustmentStatus(request.status)).length;
  const resolved = requests.filter((request) => request.status === 'RESOLVED').length;

  return (
    <SummaryCards label={t.label}>
      <SummaryCard label={t.total} value={requests.length} icon={ClipboardList} />
      <SummaryCard label={t.open} value={open} icon={Hourglass} tone="warning" />
      <SummaryCard label={t.resolved} value={resolved} icon={CircleCheck} tone="success" />
    </SummaryCards>
  );
}
