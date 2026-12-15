import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import styles from './RoundIcon.module.css';

/** Props of the round icon. */
export interface RoundIconProps {
  /** Lucide icon to draw, e.g. `Building2`. */
  icon: LucideIcon;
  /** `small` fits a table row; `medium` (default) matches `Avatar` on cards. */
  size?: 'small' | 'medium';
  /** CSS color of the icon, e.g. `var(--color-success)`; the circle gets a soft tint of it. */
  color?: string | undefined;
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
export function RoundIcon({ icon: Icon, size = 'medium', color }: RoundIconProps) {
  const className = [styles.icon, styles[size], color === undefined ? '' : styles.tinted]
    .filter(Boolean)
    .join(' ');
  const style =
    color === undefined ? undefined : ({ '--round-icon-color': color } as CSSProperties);
  return (
    <span className={className} style={style} aria-hidden="true">
      <Icon size={size === 'small' ? 14 : 18} />
    </span>
  );
}
