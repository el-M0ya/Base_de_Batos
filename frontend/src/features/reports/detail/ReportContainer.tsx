import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/useAuth';
import { Alert } from '../../../shared/components/feedback/Alert';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { messages } from '../../../shared/i18n/messages';
import { findReport } from '../components/reportsRegistry';
<<<<<<< Updated upstream
import { ProgramRoutinesReportAdmin, ProgramRoutinesReportTrainer } from '../program-routines/ProgramRoutinesReport';
import { Rep02View } from '../components/Rep02View';
=======
import {
  ProgramRoutinesReportAdmin,
  ProgramRoutinesReportTrainer,
} from '../program-routines/ProgramRoutinesReport';
import { ExerciseUsageReport } from '../exercise-usage/ExerciseUsageReport';
>>>>>>> Stashed changes
import { Rep03View } from '../components/Rep03View';
import { ProgramDistributionReport } from '../program-distribution/ProgramDistributionReport';
import { ProgramPerformanceReport } from '../program-performance/ProgramPerformanceReport';
import { RoutinePerformanceReport } from '../routine-performance/RoutinePerformanceReport';
import { ReportView } from '../components/ReportView';
import styles from '../components/ReportView.module.css';

const t = messages.reports.detail;

/**
 * Report detail page (`/reports/:id`): finds the report in the registry,
 * checks the user's role and renders the shared `ReportView`.
 *
 * @remarks
 * Report-specific data components plug into the shared `ReportView`; reports
 * whose data is not connected yet keep the existing coming-soon state.
 */
export function ReportContainer() {
  const { id } = useParams();
  const { user } = useAuth();
  const report = findReport(id);

  if (report === undefined) {
    return (
      <section className={styles.page}>
        <BackLink />
        <EmptyState title={t.notFoundTitle} description={t.notFoundDescription} />
      </section>
    );
  }

  if (user === null || !report.roles.includes(user.role)) {
    return (
      <section className={styles.page}>
        <BackLink />
        <Alert>{messages.auth.notAuthorized}</Alert>
      </section>
    );
  }

  if (report.id === 'rep-01') {
    return user?.role === 'administrator' ? (
      <ProgramRoutinesReportAdmin />
    ) : (
      <ProgramRoutinesReportTrainer />
    );
  }
  if (report.id === 'rep-02') return <Rep02View />;
  if (report.id === 'rep-03') return <Rep03View />;
  if (report.id === 'rep-04') return <RoutinePerformanceReport report={report} />;
  if (report.id === 'rep-05') return <ProgramDistributionReport report={report} />;
  if (report.id === 'rep-06') return <ProgramPerformanceReport report={report} />;

  return <ReportView report={report} state="coming-soon" />;
}

/** Link back to the reports catalog. */
function BackLink() {
  return (
    <Link to="/reports" className={styles.back}>
      <ArrowLeft size={16} aria-hidden="true" />
      {t.back}
    </Link>
  );
}
