import { ClipboardCheck, Eye } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { RecordCard } from '../../../shared/components/lists/RecordCard';
import { RecordList } from '../../../shared/components/lists/RecordList';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';
import { newestFirst } from './adjustmentListOrder';
import type { AdjustmentPerspective, AdjustmentRequest } from '../api/types';
import styles from './AdjustmentCardList.module.css';

const t = messages.adjustments.cards;

/** Props of the adjustment request cards. */
export interface AdjustmentCardListProps {
  /** Requests to display; the screen shows its own empty and loading states. */
  requests: readonly AdjustmentRequest[];
  /** Accessible name of the list. */
  label: string;
  /** Decides whether the subtitle names the client (trainer) or the trainer (client). */
  perspective: AdjustmentPerspective;
  /** Opens the read-only detail (reason and result) of a request. */
  onView: (request: AdjustmentRequest) => void;
  /** Opens the resolution form; when omitted no card offers "Resolver". */
  onResolve?: ((request: AdjustmentRequest) => void) | undefined;
  /** Whether a card offers "Resolver" instead of "Ver detalle". Defaults to every card. */
  canResolve?: ((request: AdjustmentRequest) => boolean) | undefined;
}

/**
 * Adjustment requests as a column of cards, newest first, on every screen.
 *
 * @remarks
 * Same layout as the routine cards: program icon and name, the routine as
 * title, the counterpart in gray, the status icon (its text only for screen
 * readers and as a tooltip) and the request
 * date. Each card has one button, "Resolver" when the trainer can resolve the
 * request and "Ver detalle" otherwise, so the reason and the result stay in
 * the dialog and the cards stay short.
 *
 * @param props - List properties.
 */
export function AdjustmentCardList({
  requests,
  label,
  perspective,
  onView,
  onResolve,
  canResolve,
}: AdjustmentCardListProps) {
  /** "Resolver" when the trainer can resolve the request, otherwise "Ver detalle". */
  function renderAction(request: AdjustmentRequest) {
    if (onResolve !== undefined && canResolve?.(request) !== false) {
      return (
        <Button
          variant="primary"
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
        variant="secondary"
        onClick={() => onView(request)}
        aria-label={t.viewLabel(subject)}
        icon={<Eye size={16} aria-hidden="true" />}
      >
        {t.viewButton}
      </Button>
    );
  }

  return (
    <RecordList label={label} count={t.count(requests.length)}>
      {newestFirst(requests).map((request) => (
        <RecordCard
          key={request.id}
          leading={<ProgramIcon programId={request.programId} />}
          eyebrow={request.programName}
          title={request.routineName}
          subtitle={
            perspective === 'trainer'
              ? t.requestedBy(request.clientName)
              : t.handledBy(request.trainerName)
          }
          trailing={
            <span className={styles.trailing}>
              <AdjustmentStatusBadge status={request.status} size="large" hideLabel />
              {renderAction(request)}
            </span>
          }
          note={t.requestedOn(formatDate(request.requestDate))}
        />
      ))}
    </RecordList>
  );
}
