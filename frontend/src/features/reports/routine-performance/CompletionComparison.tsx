import { forwardRef } from 'react';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import { getRoutineCompletionTone, type ClientPerformance } from './routinePerformanceData';
import styles from './CompletionComparison.module.css';

const t = messages.reports.routinePerformance;

/** Props of the completion comparison (RF-43). */
export interface CompletionComparisonProps {
  /** Clients with sessions, already in display order. */
  clients: readonly ClientPerformance[];
  /** Mean completion, drawn as a dashed line; `null` hides it. */
  averageRate: number | null;
}

function clampRate(rate: number): number {
  return Math.min(1, Math.max(0, rate));
}

/**
 * Horizontal completion bars, one per client, with the average as a dashed
 * vertical line. Plain CSS so the PDF capture needs no chart library; the ref
 * points at the panel for that capture.
 */
export const CompletionComparison = forwardRef<HTMLElement, CompletionComparisonProps>(
  function CompletionComparison({ clients, averageRate }, ref) {
    const average = averageRate === null ? null : clampRate(averageRate);

    return (
      <section ref={ref} className={styles.panel} aria-labelledby="rep04-comparison-title">
        <header className={styles.header}>
          <h2 id="rep04-comparison-title" className={styles.title}>
            {t.comparisonTitle}
          </h2>
          <p className={styles.description}>{t.comparisonDescription}</p>
        </header>

        {clients.length === 0 ? (
          <p className={styles.empty}>{t.comparisonEmpty}</p>
        ) : (
          <div className={styles.chart}>
            {average !== null && (
              <div className={styles.averageRow} aria-hidden="true">
                <span className={styles.name} />
                <div className={styles.averageTrack}>
                  <span className={styles.averageLabel} style={{ left: `${average * 100}%` }}>
                    {t.averageLabel(formatPercent(average))}
                  </span>
                </div>
                <span className={styles.value} />
              </div>
            )}
            <ul className={styles.rows}>
              {clients.map((client) => {
                const rate = clampRate(client.completionRate ?? 0);
                const percent = formatPercent(rate);
                return (
                  <li key={client.clientId} className={styles.row}>
                    <span className={styles.name}>{client.clientName}</span>
                    <div
                      className={styles.track}
                      role="img"
                      aria-label={t.barAccessibleName(client.clientName, percent)}
                    >
                      <span
                        className={`${styles.bar} ${styles[getRoutineCompletionTone(rate)]}`}
                        style={{ width: `${rate * 100}%` }}
                      />
                      {average !== null && (
                        <span
                          className={styles.averageLine}
                          style={{ left: `${average * 100}%` }}
                        />
                      )}
                    </div>
                    <span className={styles.value}>{percent}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    );
  },
);
