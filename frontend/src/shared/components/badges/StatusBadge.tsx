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
  /** Whether to show only the icon while keeping the status label accessible. */
  iconOnly?: boolean;
  /** Accessible name used when the badge is icon-only. */
  ariaLabel?: string;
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
export function StatusBadge({
  tone,
  icon: Icon,
  iconOnly = false,
  ariaLabel,
  children,
}: StatusBadgeProps) {
  return (
    <span
      className={`${styles.status} ${iconOnly ? styles.iconOnly : ''}`}
      role={iconOnly ? 'img' : undefined}
      aria-label={iconOnly ? ariaLabel : undefined}
    >
      <span className={`${styles.square} ${styles[tone]}`} aria-hidden="true">
        <Icon size={16} />
      </span>
      <span className={iconOnly ? styles.visuallyHidden : undefined}>{children}</span>
    </span>
  );
}
