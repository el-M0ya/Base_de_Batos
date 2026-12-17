import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { useActiveRoutine } from '../../../shared/hooks/useActiveRoutine';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { messages } from '../../../shared/i18n/messages';
import { useRoutinePerformance } from '../api/useReportsData';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import { RoutineSummaryCard } from './RoutineSummaryCard';
import { getRoutineCompletionTone, toClientPerformances } from './routinePerformanceData';
import styles from './ClientRoutinePerformance.module.css';

const t = messages.reports.routinePerformance;

/**
 * REP-04 for clients: their active routine and their own progress in it. The
 * backend filters the rows to the client, so there is no selector, comparison
 * or sort.
 */
export function ClientRoutinePerformance({
  report,
  clientId,
}: {
  report: ReportDefinition;
  clientId: string;
}) {
  const activeQuery = useActiveRoutine(clientId);
  const active = activeQuery.data ?? null;
  const performanceQuery = useRoutinePerformance(active?.routineId);
  const own = toClientPerformances(performanceQuery.data ?? [])[0] ?? null;

  let state: ReportViewState = 'ready';
  let onRetry: (() => void) | undefined;
  if (activeQuery.isPending) state = 'loading';
  else if (activeQuery.isError) [state, onRetry] = ['error', () => void activeQuery.refetch()];
  else if (active !== null && performanceQuery.isError)
    [state, onRetry] = ['error', () => void performanceQuery.refetch()];
  else if (active !== null && !performanceQuery.isSuccess) state = 'loading';

  const rate = own?.completionRate ?? null;

  return (
    <ReportView
      report={{ ...report, title: t.clientTitle }}
      state={state}
      {...(onRetry !== undefined ? { onRetry } : {})}
    >
      {active === null ? (
        <EmptyState title={t.noActiveRoutineTitle} description={t.noActiveRoutineDescription} />
      ) : (
        <RoutineSummaryCard
          eyebrow={t.clientEyebrow(active.programName)}
          routineName={active.name}
          intensity={active.intensity}
          exerciseCount={active.exercises.length}
          exerciseNames={active.exercises.map((exercise) => exercise.name)}
        >
          {own === null || rate === null ? (
            <p className={styles.noSessions}>{t.clientNoSessions}</p>
          ) : (
            <div className={styles.progress}>
              <div className={styles.figures}>
                <strong className={styles.rate}>{formatPercent(rate)}</strong>
                <span className={styles.completed}>
                  {t.clientCompleted(own.completedSessionCount, own.sessionCount)}
                </span>
              </div>
              <div className={styles.track} aria-hidden="true">
                <span
                  className={`${styles.bar} ${styles[getRoutineCompletionTone(rate)]}`}
                  style={{ width: `${Math.min(1, Math.max(0, rate)) * 100}%` }}
                />
              </div>
            </div>
          )}
        </RoutineSummaryCard>
      )}
    </ReportView>
  );
}
