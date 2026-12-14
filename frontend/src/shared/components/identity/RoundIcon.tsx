import type { LucideIcon } from 'lucide-react';
import styles from './RoundIcon.module.css';

/** Props of the round icon. */
export interface RoundIconProps {
  /** Lucide icon to draw, e.g. `Building2`. */
  icon: LucideIcon;
  /** `small` fits a table row; `medium` (default) matches `Avatar` on cards. */
  size?: 'small' | 'medium';
}

/**
 * Round tinted icon shown before a record's name, same circle as `Avatar`.
 *
 * @remarks
 * Marks what kind of record a card shows (a site, a program, a muscle group),
 * so cards of different screens line up and look alike. Decorative: the name
 * next to it is what counts.
 *
 * @param props - Icon properties.
 */
export function RoundIcon({ icon: Icon, size = 'medium' }: RoundIconProps) {
  return (
    <span className={`${styles.icon} ${styles[size]}`} aria-hidden="true">
      <Icon size={size === 'small' ? 14 : 18} />
    </span>
  );
}
