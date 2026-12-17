import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { messages } from '../../../shared/i18n/messages';
import {
  correlationReading,
  correlationSign,
  formatCorrelation,
  scalePosition,
  type CalculatedCorrelation,
} from './correlationData';
import styles from './CorrelationCard.module.css';

const t = messages.reports.programPerformance.correlation;

/**
 * One program of REP-06a: its coefficient as a dot on a −1…0…1 track, the
 * value, its reading and the observations behind it.
 */
export function CorrelationCard({ row }: { row: CalculatedCorrelation }) {
  const value = formatCorrelation(row.correlation, messages.common.emptyValue);
  const sign = correlationSign(row.correlation);

  return (
    <article className={styles.card} aria-labelledby={`correlation-${row.programId}`}>
      <header className={styles.header}>
        <ProgramIcon size="small" programId={row.programId} />
        <h3 id={`correlation-${row.programId}`} className={styles.title}>
          {row.programName}
        </h3>
        <strong className={`${styles.value} ${styles[sign]}`}>{value}</strong>
      </header>
      <div className={styles.scale} role="img" aria-label={t.scaleLabel(value)}>
        <span className={styles.track} />
        <span className={styles.zero} />
        <span
          className={`${styles.dot} ${styles[sign]}`}
          style={{ left: `${scalePosition(row.correlation)}%` }}
        />
      </div>
      <div className={styles.ticks} aria-hidden="true">
        <span>-1</span>
        <span>0</span>
        <span>+1</span>
      </div>
      <p className={styles.meta}>
        <span className={styles.reading}>{correlationReading(row.correlation)}</span>
        {' · '}
        {t.observationCount(row.observationCount)}
      </p>
    </article>
  );
}
