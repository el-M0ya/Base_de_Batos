import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { ClientEnrollment } from '../api/types';
import styles from '../components/ProgramAccessCards.module.css';

const t = messages.programAccess.enrollments.cards;

/** Props of the enrollment cards. */
export interface EnrollmentCardListProps {
  /** Enrollments of the selected client, newest first. */
  enrollments: readonly ClientEnrollment[];
}

/**
 * Phone layout of a client's enrollments: one card each (mobile prototype).
 *
 * @remarks
 * Program icon, a small "Programa" label and the name, then a strip with the
 * enrollment date. The cards keep the API order (newest first), which reads
 * like a timeline on a phone; the desktop table sorts by program instead.
 *
 * @param props - List properties.
 */
export function EnrollmentCardList({ enrollments }: EnrollmentCardListProps) {
  return (
    <div className={styles.cards}>
      <p className={styles.count}>{t.count(enrollments.length)}</p>
      <ul className={styles.list} aria-label={t.listLabel}>
        {enrollments.map((enrollment) => (
          <li key={enrollment.programId} className={styles.card}>
            <div className={styles.cardHeader}>
              <ProgramIcon />
              <div className={styles.titles}>
                <span className={styles.eyebrow}>{t.programLabel}</span>
                <span className={styles.title}>{enrollment.programName}</span>
              </div>
            </div>
            <p className={styles.meta}>
              <span>{t.dateLabel}</span>
              <span className={styles.highlight}>{formatDate(enrollment.enrollmentDate)}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
