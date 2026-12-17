import type { ReactNode } from 'react';
import { Activity } from 'lucide-react';
import { messages } from '../../../shared/i18n/messages';
import { useExerciseAbandonmentReport } from '../api/useReportsData';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import styles from './sections.module.css';

const t = messages.reports.programPerformance.abandonment;

/**
 * REP-06b (RF-41): the ten exercises with the highest abandonment rate.
 *
 * @remarks
 * Sessions store one completion flag for the whole session, so the backend
 * answers `DEFINITION_PENDING`. The section explains what data is missing
 * until the team decides how to measure it; it has no PDF.
 *
 * @param tabs - The section tabs, kept in the filter bar.
 */
export function AbandonmentSection({
  report,
  tabs,
}: {
  report: ReportDefinition;
  tabs: ReactNode;
}) {
  const query = useExerciseAbandonmentReport();

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';

  const isPending = query.data?.status === 'DEFINITION_PENDING';

  return (
    <ReportView report={report} state={state} filters={tabs} onRetry={() => void query.refetch()}>
      <div className={styles.pending}>
        <span className={styles.pendingIcon} aria-hidden="true">
          <Activity size={22} />
        </span>
        <div>
          <h2 className={styles.pendingTitle}>{isPending ? t.pendingTitle : t.unsupportedTitle}</h2>
          <p className={styles.pendingText}>
            {isPending ? t.pendingDescription : t.unsupportedDescription}
          </p>
          {isPending && <p className={styles.pendingText}>{t.pendingNext}</p>}
        </div>
      </div>
    </ReportView>
  );
}
