import { Badge } from '../../../shared/components/badges/Badge';
import { IntensityLabel } from '../../../shared/components/badges/IntensityLabel';
import { messages } from '../../../shared/i18n/messages';
import type { RankedExerciseUsageRow } from './exerciseUsageData';
import styles from './UsageRankingItem.module.css';

const t = messages.reports.rep02;

interface UsageRankingItemProps {
  /** The ranked row to display. */
  item: RankedExerciseUsageRow;
  /** Maximum usage count across all visible rows (for proportional bar width). */
  maxUsageCount: number;
  /** Whether this item is in the top 3 (for primary-colored rank). */
  isTop3: boolean;
}

/**
 * One row in the exercise usage ranking.
 *
 * Shows: rank number, exercise name, muscle group badge, intensity label,
 * usage count, and a proportional bar comparing to maxUsageCount.
 */
export function UsageRankingItem({ item, maxUsageCount, isTop3 }: UsageRankingItemProps) {
  const barWidth = maxUsageCount > 0 ? (item.usageCount / maxUsageCount) * 100 : 0;

  return (
    <article className={styles.item}>
      <div className={styles.rankWrapper}>
        <span className={`${styles.rank} ${isTop3 ? styles.top3 : ''}`}>{item.rank}</span>
      </div>

      <div className={styles.content}>
        <div className={styles.nameRow}>
          <span className={styles.exerciseName}>{item.exerciseName}</span>
          <span className={styles.usageCount}>{t.usageCount(item.usageCount)}</span>
        </div>

        <div className={styles.badges}>
          <Badge tone="info" dot={false}>
            {item.muscleGroupName}
          </Badge>
          <IntensityLabel intensity={item.routineIntensity} />
        </div>
      </div>

      <div className={styles.barContainer}>
        <div
          className={styles.bar}
          style={{ width: `${barWidth}%` } as React.CSSProperties}
          role="img"
          aria-label={t.barLabel(Math.round(barWidth))}
        />
      </div>
    </article>
  );
}
