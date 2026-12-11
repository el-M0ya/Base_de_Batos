import { useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import type { Rep01Result } from '../api/types';
import { useRep01 } from '../api/useReports';
import { findReport } from './reportsRegistry';
import { ProgramReportFilters } from './ReportFilters';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import { groupRep01ByIntensity } from './rep01Data';
import styles from './Rep01View.module.css';

const t = messages.reports.rep01;

interface AppliedRep01Filters {
  programId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ActiveSort {
  accessor: keyof Rep01Result | null;
  direction: SortDirection;
}

const columns: ColumnDef<Rep01Result>[] = [
  { accessor: 'trainerName', header: t.columns.trainerName },
  { accessor: 'creationDate', header: t.columns.creationDate },
  { accessor: 'status', header: t.columns.status },
  { accessor: 'totalExercises', header: t.columns.totalExercises },
  { accessor: 'intensityLevel', header: t.columns.intensityLevel },
  { accessor: 'cardioRatio', header: t.columns.cardioRatio },
  { accessor: 'strengthRatio', header: t.columns.strengthRatio },
  { accessor: 'flexibilityRatio', header: t.columns.flexibilityRatio },
  {
    accessor: 'coveredMuscleGroupIds',
    header: t.columns.coveredMuscleGroupIds,
    render: (row) => row.coveredMuscleGroupIds.join(', '),
  },
];

/** Standalone presentational container for REP-01. */
export function Rep01View() {
  const { user } = useAuth();
  const report = findReport('rep-01');
  const [applied, setApplied] = useState<AppliedRep01Filters | null>(null);
  const [_sort, setSort] = useState<ActiveSort>({
    accessor: null,
    direction: undefined,
  });
  const query = useRep01({
    programId: applied?.programId ?? null,
    startDate: applied?.startDate,
    endDate: applied?.endDate,
  });

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  const allowedRoles: UserRole[] = report.roles;
  if (user === null || !allowedRoles.includes(user.role)) {
    return <Alert>{messages.auth.notAuthorized}</Alert>;
  }

  let state: 'loading' | 'error' | 'empty' | 'ready';
  if (query.isLoading) state = 'loading';
  else if (query.isError) state = 'error';
  else if (applied === null || query.data === undefined || query.data.length === 0) state = 'empty';
  else state = 'ready';

  const rows = query.data ?? [];
  const chartData = groupRep01ByIntensity(rows);

  return (
    <ReportView
      report={report}
      state={state}
      filters={<ProgramReportFilters onApply={(filters) => setApplied(filters)} />}
      onRetry={() => void query.refetch()}
    >
      {state === 'ready' && (
        <div className={styles.content}>
          <ReportSectionPanel
            chart={{
              title: t.chartTitle,
              valueLabel: t.chartValueLabel,
              data: chartData,
            }}
            columns={columns}
            rows={rows}
            tableLabel={t.tableLabel}
            onSortChange={(accessor, direction) =>
              setSort({ accessor: accessor as keyof Rep01Result | null, direction })
            }
          />
        </div>
      )}
    </ReportView>
  );
}
