import { useId } from 'react';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentRequestDetails } from './AdjustmentRequestDetails';
import { AdjustmentResultDetail } from './AdjustmentResultDetail';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';
import type { AdjustmentPerspective, AdjustmentRequest } from '../api/types';
import styles from './AdjustmentDialog.module.css';

const t = messages.adjustments.details;

/** Props of the detail dialog. */
export interface AdjustmentDetailDialogProps {
  /** Request to show; the dialog is open while it is defined. */
  request: AdjustmentRequest | undefined;
  /** Decides whether the card shows the client or the trainer. */
  perspective: AdjustmentPerspective;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * Read-only dialog with everything about one request.
 *
 * @remarks
 * Keeps the tables short: the reason and the result live here instead of in
 * table columns. It only composes existing pieces (details card, status
 * badge and result detail), so it shows them exactly as elsewhere.
 *
 * @param props - Dialog properties.
 */
export function AdjustmentDetailDialog({
  request,
  perspective,
  onClose,
}: AdjustmentDetailDialogProps) {
  const resultTitleId = useId();

  return (
    <Modal isOpen={request !== undefined} onClose={onClose} title={t.title}>
      {request !== undefined && (
        <div className={styles.body}>
          <AdjustmentRequestDetails request={request} perspective={perspective} />
          <section className={styles.result} aria-labelledby={resultTitleId}>
            <div className={styles.resultHeader}>
              <h3 id={resultTitleId} className={styles.resultTitle}>
                {t.resultTitle}
              </h3>
              <AdjustmentStatusBadge status={request.status} />
            </div>
            <AdjustmentResultDetail request={request} />
          </section>
        </div>
      )}
    </Modal>
  );
}
