import type { ReactNode } from 'react';
import styles from './Badge.module.css';

/**
 * Color meaning of a badge, mapped to the FORJA status tokens.
 *
 * @remarks
 * - `success`: done or allowed (green).
 * - `warning`: something is missing, not an error (amber).
 * - `info`: waiting or informative (lavender).
 * - `error`: rejected or failed (red).
 * - `neutral`: closed or no longer relevant (gray).
 */
export type BadgeTone = 'success' | 'warning' | 'info' | 'error' | 'neutral' | 'white';

/** Props of the badge. */
export interface BadgeProps {
  /** Color meaning. */
  tone: BadgeTone;
  /** Text of the badge; always written, so color is never the only cue. */
  children: ReactNode;
  /** Icon shown instead of the leading dot (mark it `aria-hidden`). */
  icon?: ReactNode;
  /** Whether to show the tone-colored leading dot. Defaults to true. */
  dot?: boolean;
  /** Compact spacing for small table/status badges. */
  compact?: boolean;
}

/**
 * Small pill with a tinted background, colored text and a leading dot.
 *
 * @remarks
 * For tags and chips (programs, muscle groups, permissions), alone or in a
 * `BadgeList`. Statuses of a record use `StatusBadge` instead.
 *
 * @example
 * ```tsx
 * <Badge tone="success">Fuerza</Badge>
 * ```
 *
 * @param props - Badge properties.
 */
export function Badge({ tone, children, icon, dot = true, compact = false }: BadgeProps) {
  const className = [
    styles.badge,
    styles[tone],
    dot && icon === undefined ? styles.dot : undefined,
    compact ? styles.compact : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span className={className}>
      {icon}
      {children}
    </span>
  );
}
