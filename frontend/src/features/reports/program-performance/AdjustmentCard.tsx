import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import type { AdjustmentCohortComparison } from '../api/types';
import { differenceInPoints } from './adjustmentData';
import styles from './AdjustmentCard.module.css';

const t = messages.reports.programPerformance.adjustments;

/**
 * One site and program of REP-06c: completion of the clients who asked for an
 * adjustment against the site average, and the difference in points colored
 * by sign.
 */
export function AdjustmentCard({ row }: { row: AdjustmentCohortComparison }) {
  const points = differenceInPoints(row);
  const tone = points === null ? styles.neutral : points < 0 ? styles.negative : styles.positive;

  return (
    <article className={styles.card} aria-labelledby={`adjustment-${row.siteId}-${row.programId}`}>
      <h3 id={`adjustment-${row.siteId}-${row.programId}`} className={styles.title}>
        {row.siteName} · {row.programName}
      </h3>
      <dl className={styles.bars}>
        <Bar
          label={t.cohortLabel(row.adjustmentClientCount)}
          value={row.adjustmentCohortCompletionRate}
          fill={styles.cohort}
        />
        <Bar label={t.siteLabel} value={row.siteAverageCompletionRate} fill={styles.site} />
      </dl>
      <p className={`${styles.difference} ${tone}`}>
        {points === null ? t.noDifference : t.difference(points)}
      </p>
    </article>
  );
}

/** Label, bar and percentage of one rate. */
function Bar({
  label,
  value,
  fill,
}: {
  label: string;
  value: number | null;
  fill: string | undefined;
}) {
  const width = value === null ? 0 : Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={styles.bar}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.track} aria-hidden="true">
        <span className={`${styles.fill} ${fill ?? ''}`} style={{ width: `${width}%` }} />
      </dd>
      <dd className={styles.value}>{formatPercent(value)}</dd>
    </div>
  );
}
