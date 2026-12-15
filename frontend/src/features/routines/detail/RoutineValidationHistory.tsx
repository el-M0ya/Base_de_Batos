import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineValidation } from '../../../shared/types/routine';
import styles from './RoutineValidationHistory.module.css';

const t = messages.routineDetail;

/** Props for the validation history component. */
export interface RoutineValidationHistoryProps {
  /** Validation records for the routine. */
  validations: RoutineValidation[];
  /** Reviewer names by id; a missing name falls back to "Revisor #id". */
  reviewerNames: ReadonlyMap<number, string>;
}

/**
 * Renders the validation history of a routine (RF-25) as a vertical timeline, oldest first.
 *
 * @remarks
 * The heading belongs to the panel that holds it.
 */
export function RoutineValidationHistory({
  validations,
  reviewerNames,
}: RoutineValidationHistoryProps) {
  if (validations.length === 0) {
    return <p className={styles.empty}>{t.noValidations}</p>;
  }

  const ordered = [...validations].sort(
    (first, second) =>
      first.validationDate.localeCompare(second.validationDate) || first.id - second.id,
  );

  return (
    <ol className={styles.timeline}>
      {ordered.map((validation) => (
        <li
          key={validation.id}
          className={`${styles.item} ${validation.decision === 'APPROVED' ? styles.approved : styles.rejected}`}
        >
          <RoutineStatusBadge status={validation.decision} />
          <p className={styles.meta}>
            {t.reviewedBy(
              reviewerNames.get(validation.idReviewer) ??
                t.reviewerReference(String(validation.idReviewer)),
            )}
            {' · '}
            {formatDate(validation.validationDate)}
          </p>
          {validation.observations !== undefined && validation.observations.trim() !== '' && (
            <blockquote className={styles.observations}>{validation.observations}</blockquote>
          )}
        </li>
      ))}
    </ol>
  );
}
