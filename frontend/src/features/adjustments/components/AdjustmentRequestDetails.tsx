import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentPerspective, AdjustmentRequest } from '../api/types';
import styles from './AdjustmentRequestDetails.module.css';

const t = messages.adjustments.details;

/** Props of the request details. */
export interface AdjustmentRequestDetailsProps {
  /** Request to describe. */
  request: AdjustmentRequest;
  /** A trainer sees who asked; a client sees which trainer handles it. */
  perspective: AdjustmentPerspective;
}

/**
 * Read-only card with the counterpart, the routine and the reason.
 *
 * @remarks
 * Shown in the detail dialog and above the resolution form, so the trainer
 * reads the client's reason while writing the adjustment, as in the FORJA
 * trainer mockup.
 *
 * @param props - Details properties.
 */
export function AdjustmentRequestDetails({ request, perspective }: AdjustmentRequestDetailsProps) {
  const counterpart =
    perspective === 'trainer'
      ? { label: t.clientLabel, value: request.clientName }
      : { label: t.trainerLabel, value: request.trainerName };

  return (
    <dl className={styles.details}>
      <div className={styles.item}>
        <dt className={styles.label}>{counterpart.label}</dt>
        <dd className={styles.value}>{counterpart.value}</dd>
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
