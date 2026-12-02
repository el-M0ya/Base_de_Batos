import { messages } from '../../shared/i18n/messages';
import type { AdjustmentRequest } from './types';
import styles from './AdjustmentRequestDetails.module.css';

const t = messages.adjustments.resolutionForm;

/** Props of the request details. */
export interface AdjustmentRequestDetailsProps {
  /** Request to describe. */
  request: AdjustmentRequest;
}

/**
 * Read-only card with who asked, for which routine and why.
 *
 * @remarks
 * Shown above the resolution form so the trainer reads the client's reason
 * while writing the adjustment, as in the FORJA trainer mockup.
 *
 * @param props - Details properties.
 */
export function AdjustmentRequestDetails({ request }: AdjustmentRequestDetailsProps) {
  return (
    <dl className={styles.details}>
      <div className={styles.item}>
        <dt className={styles.label}>{t.clientLabel}</dt>
        <dd className={styles.value}>{request.clientName}</dd>
      </div>
      <div className={styles.item}>
        <dt className={styles.label}>{t.routineLabel}</dt>
        <dd className={styles.value}>{request.routineName}</dd>
      </div>
      <div className={`${styles.item} ${styles.reason}`}>
        <dt className={styles.label}>{t.reasonLabel}</dt>
        <dd className={styles.value}>
          <blockquote className={styles.quote}>{request.reason}</blockquote>
        </dd>
      </div>
    </dl>
  );
}
