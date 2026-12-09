import { messages } from '../../../shared/i18n/messages';
import type { RoutinePerformanceRow } from '../reportsApi';
import { getRoutineCompletionTone } from '../routinePerformancePresentation';
import styles from './RoutineCompletionChart.module.css';

const t = messages.reports.routinePerformance;

function formatPercent(value: number): string {
  return new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 0 }).format(value);
}

/** Compact horizontal completion bars matching the REP-04 prototype. */
export function RoutineCompletionChart({ rows }: { rows: RoutinePerformanceRow[] }) {
  return (
    <section className={styles.panel} aria-labelledby="rep04-chart-title">
      <header className={styles.heading}>
        <h2 id="rep04-chart-title">{t.chartTitle}</h2>
        <p>{t.chartDescriptor}</p>
      </header>
      <div className={styles.rows}>
        {rows.map((row, index) => {
          const rate = Math.min(1, Math.max(0, row.completionRate ?? 0));
          const tone = getRoutineCompletionTone(rate);
          const label = row.clientName ?? t.unknownClient;
          const percent = formatPercent(rate);
          return (
            <div className={styles.row} key={`${row.clientId ?? 'unassigned'}-${index}`}>
              <div className={styles.rowHeading}>
                <span className={styles.client}>{label}</span>
                <strong
                  className={`${styles.value} ${tone === 'success' ? styles.successValue : styles.infoValue}`}
                >
                  {percent}
                </strong>
              </div>
              <div
                className={styles.track}
                role="progressbar"
                aria-label={t.chartBarAccessibleName(label, percent)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(rate * 100)}
              >
                <span
                  className={`${styles.bar} ${tone === 'success' ? styles.successBar : styles.infoBar}`}
                  style={{ width: `${rate * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
