import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentRequest } from '../api/types';
import styles from './AdjustmentResultDetail.module.css';

const t = messages.adjustments.result;

/** Props of the result detail. */
export interface AdjustmentResultDetailProps {
  /** Request whose outcome is displayed. */
  request: AdjustmentRequest;
}

/**
 * Shows what happened to a request: the trainer's result, or why there is none yet.
 *
 * @remarks
 * A resolved request shows the resulting routine, the adjustment description
 * and who answered and when. An open request says it is waiting for the
 * trainer; a cancelled one says so.
 *
 * @param props - Result detail properties.
 */
export function AdjustmentResultDetail({ request }: AdjustmentResultDetailProps) {
  const { result } = request;

  if (result === undefined) {
    return (
      <p className={styles.placeholder}>
        {request.status === 'CANCELLED' ? t.cancelled : t.pending}
      </p>
    );
  }

  return (
    <div className={styles.result}>
      <p className={styles.routine}>
        <span className={styles.routineLabel}>{t.resultingRoutine}</span>
        {result.resultingRoutineName ?? t.noResultingRoutine}
      </p>
      <p className={styles.description}>{result.description}</p>
      <p className={styles.meta}>
        {t.respondedBy(result.resolverTrainerName, formatDate(result.responseDate))}
      </p>
    </div>
  );
}
