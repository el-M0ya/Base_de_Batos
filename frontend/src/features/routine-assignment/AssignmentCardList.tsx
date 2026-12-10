import { ProgramIcon } from '../../shared/components/identity/ProgramIcon';
import { RoutineStatusBadge } from '../../shared/components/badges/RoutineStatusBadge';
import { messages } from '../../shared/i18n/messages';
import type { AssignmentRow } from './api/types';
import { validityText } from './components/validityText';
import styles from './AssignmentCardList.module.css';

const t = messages.routineAssignment;

/** Props of the assignment cards. */
export interface AssignmentCardListProps {
  /** Active assignments of the selected client, newest first. */
  assignments: readonly AssignmentRow[];
}

/**
 * Phone layout of a client's assignments: one card each (mobile prototype).
 *
 * @remarks
 * Program icon, "Rutina #id" and the program, the status badge on the right,
 * then a strip with the period. The cards keep the API order (newest first),
 * which reads like a timeline on a phone.
 *
 * @param props - List properties.
 */
export function AssignmentCardList({ assignments }: AssignmentCardListProps) {
  return (
    <div className={styles.cards}>
      <p className={styles.count}>{t.heading(assignments.length)}</p>
      <ul className={styles.list} aria-label={t.cards.listLabel}>
        {assignments.map(({ id, routineId, routine, startDate, endDate }) => (
          <li key={id} className={styles.card}>
            <div className={styles.cardHeader}>
              <ProgramIcon />
              <div className={styles.titles}>
                <span className={styles.title}>{t.routineLabel(routineId)}</span>
                <span className={styles.subtitle}>
                  {routine?.programName ?? messages.common.emptyValue}
                </span>
              </div>
              {routine !== undefined && <RoutineStatusBadge status={routine.status} />}
            </div>
            <p className={styles.meta}>{validityText(startDate, endDate)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
