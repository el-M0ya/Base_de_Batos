import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { BadgeTone } from './Badge';
import styles from './StatusBadge.module.css';

/** Props of the status badge. */
export interface StatusBadgeProps {
  /** Color meaning, shared with `Badge`. */
  tone: BadgeTone;
  /** Icon of the status (e.g. `CircleCheck` for approved), drawn in the tinted square. */
  icon: LucideIcon;
  /** `medium` (default) fits tables and forms; `large` gives cards a bigger icon square. */
  size?: 'medium' | 'large';
  /** Status text; always written, so color and icon are never the only cue. */
  children: ReactNode;
}

/**
 * Status of a record: a small tinted square with an icon, then the label.
 *
 * @remarks
 * The look of frontend_models/routine-assignment ("Estado de la rutina"):
 * the color sits in the square and the text keeps the normal text color, so
 * a column of statuses stays readable. Each feature maps its statuses to a
 * tone and an icon; tags and chips use `Badge` instead.
 *
 * @example
 * ```tsx
 * <StatusBadge tone="success" icon={CircleCheck}>Aprobada</StatusBadge>
 * ```
 *
 * @param props - Badge properties.
 */
export function StatusBadge({ tone, icon: Icon, size = 'medium', children }: StatusBadgeProps) {
  const squareClass = [styles.square, styles[tone], size === 'large' ? styles.large : '']
    .filter(Boolean)
    .join(' ');
  return (
    <span className={styles.status}>
      <span className={squareClass} aria-hidden="true">
        <Icon size={size === 'large' ? 20 : 16} />
      </span>
      <span>{children}</span>
    </span>
  );
}
