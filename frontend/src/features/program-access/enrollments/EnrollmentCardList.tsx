import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { RecordCard } from '../../../shared/components/lists/RecordCard';
import { RecordList } from '../../../shared/components/lists/RecordList';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { sortAlphabetically } from '../../../shared/utils/sortAlphabetically';
import type { ClientEnrollment } from '../api/types';

const t = messages.programAccess.enrollments.cards;

/** Props of the enrollment cards. */
export interface EnrollmentCardListProps {
  /** Enrollments of the selected client. */
  enrollments: readonly ClientEnrollment[];
}

/**
 * A client's enrollments as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Program icon and name, with the enrollment date in gray in the bottom-right
 * corner. Sorted by program name, like the table it replaces. Read-only: the
 * backend has no endpoints to change or remove an enrollment, so the cards
 * have no "⋯" menu.
 *
 * @param props - List properties.
 */
export function EnrollmentCardList({ enrollments }: EnrollmentCardListProps) {
  return (
    <RecordList label={t.listLabel} count={t.count(enrollments.length)}>
      {sortAlphabetically(enrollments, (enrollment) => enrollment.programName).map((enrollment) => (
        <RecordCard
          key={enrollment.programId}
          leading={<ProgramIcon />}
          title={enrollment.programName}
          note={t.enrolledOn(formatDate(enrollment.enrollmentDate))}
        />
      ))}
    </RecordList>
  );
}
