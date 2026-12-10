import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineValidation } from '../../../shared/types/routine';
import styles from './RoutineValidationHistory.module.css';

const t = messages.routines.detail;

/** Props for the validation history component. */
export interface RoutineValidationHistoryProps {
  /** Validation records for the routine. */
  validations: RoutineValidation[];
}

/** Renders the validation history of a routine (RF-25). */
export function RoutineValidationHistory({ validations }: RoutineValidationHistoryProps) {
  if (validations.length === 0) {
    return <EmptyState title={t.noValidations} />;
  }

  return (
    <section className={styles.section} aria-labelledby="routine-validations-title">
      <h2 id="routine-validations-title">{t.validations}</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Fecha</th>
            <th>Decisión</th>
            <th>Observaciones</th>
          </tr>
        </thead>
        <tbody>
          {validations.map((validation) => (
            <tr key={validation.id} className={styles.row}>
              <td>#{validation.id}</td>
              <td>{validation.validationDate}</td>
              <td>
                <RoutineStatusBadge status={validation.decision} />
              </td>
              <td>{validation.observations ?? <span className={styles.none}>—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
