import type { LucideIcon } from 'lucide-react';
import { CircleCheck } from 'lucide-react';
import styles from './DashboardEmpty.module.css';

/** Props of the dashboard empty state. */
export interface DashboardEmptyProps {
  /** Main sentence, e.g. "No hay rutinas pendientes de revisión." */
  title: string;
  /** Optional second line in gray. */
  description?: string | undefined;
  /** Icon in the circle; a green check by default ("all done"). */
  icon?: LucideIcon;
  /** `success` (green, nothing pending) or `neutral` (gray, nothing yet). */
  tone?: 'success' | 'neutral';
}

/**
 * What a dashboard card shows when there is nothing to list.
 *
 * @remarks
 * "Nothing pending" is good news, so by default it reads as a calm green
 * check instead of a bare sentence.
 *
 * @param props - Empty state properties.
 */
export function DashboardEmpty({
  title,
  description,
  icon: Icon = CircleCheck,
  tone = 'success',
}: DashboardEmptyProps) {
  return (
    <div className={styles.empty}>
      <span className={`${styles.icon} ${styles[tone]}`} aria-hidden="true">
        <Icon size={22} />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {description !== undefined && <p className={styles.description}>{description}</p>}
      </div>
    </div>
  );
}
