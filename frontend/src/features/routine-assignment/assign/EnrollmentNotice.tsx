import { CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import type { EnrollmentCheck } from './assignmentForm';
import styles from './EnrollmentNotice.module.css';

const t = messages.routineAssignment.enrollment;

/** Icon and color of each result. */
const VARIANTS = {
  enrolled: { Icon: CircleCheck, className: styles.enrolled },
  notEnrolled: { Icon: TriangleAlert, className: styles.notEnrolled },
  unknown: { Icon: Info, className: styles.unknown },
} as const;

/** Props of the enrollment notice. */
export interface EnrollmentNoticeProps {
  /** Result of the enrollment check. */
  check: EnrollmentCheck;
  /** Name of the routine's program. */
  programName: string;
}

/**
 * Says whether the client is enrolled in the chosen routine's program.
 *
 * @remarks
 * Informative only: assigning stays possible, and the server answers with the
 * real check (R6). A status message, so screen readers announce it when the
 * routine changes.
 *
 * @param props - Notice properties.
 */
export function EnrollmentNotice({ check, programName }: EnrollmentNoticeProps) {
  const { Icon, className } = VARIANTS[check];
  const text =
    check === 'enrolled'
      ? t.enrolled(programName)
      : check === 'notEnrolled'
        ? t.notEnrolled(programName)
        : t.unknown;
  return (
    <p className={`${styles.notice} ${className ?? ''}`} role="status">
      <Icon size={18} aria-hidden="true" className={styles.icon} />
      <span>{text}</span>
    </p>
  );
}
