import { Dumbbell } from 'lucide-react';
import styles from './ProgramIcon.module.css';

/** Props of the program icon. */
export interface ProgramIconProps {
  /** `small` fits a table row; `medium` (default) matches `Avatar` on cards. */
  size?: 'small' | 'medium';
}

/**
 * Round dumbbell icon shown before a workout program's name.
 *
 * @remarks
 * Shared so every screen that lists programs (enrollments, programs, routines,
 * reports) marks them the same way. Every program gets the same icon:
 * programs have no category that could choose a different one, and varied
 * icons would suggest a meaning that does not exist. Decorative: the program
 * name next to it is what counts.
 *
 * @param props - Icon properties.
 */
export function ProgramIcon({ size = 'medium' }: ProgramIconProps) {
  return (
    <span className={`${styles.icon} ${styles[size]}`} aria-hidden="true">
      <Dumbbell size={size === 'small' ? 14 : 18} />
    </span>
  );
}
