import { useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import type { ColumnDef, SortDirection } from '../../../shared/components/DataTable/columns';
import { useAuth } from '../../../shared/auth/useAuth';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import type { Rep03Result } from '../api/types';
import { useRep03 } from '../api/useReports';
import { findReport } from './reportsRegistry';
import { ReviewerReportFilters } from './ReportFilters';
import { ReportSectionPanel } from './ReportSectionPanel';
import { ReportView } from './ReportView';
import { rep03ChartData, translateRep03Decision } from './rep03Data';
import styles from './Rep03View.module.css';

const t = messages.reports.rep03;

interface AppliedRep03Filters {
  reviewerId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ActiveSort {
  accessor: keyof Rep03Result | null;
  direction: SortDirection;
}

const columns: ColumnDef<Rep03Result>[] = [
  { accessor: 'idRoutine', header: t.columns.idRoutine },
  { accessor: 'reviewerName', header: t.columns.reviewerName },
  { accessor: 'validationDate', header: t.columns.validationDate },
  {
    accessor: 'decision',
    header: t.columns.decision,
    render: (row) => translateRep03Decision(row.decision),
  },
  {
    accessor: 'observations',
    header: t.columns.observations,
    render: (row) => row.observations ?? t.noObservations,
  },
];

/** Standalone view for REP-03. */
export function Rep03View() {
  const { user } = useAuth();
  const report = findReport('rep-03');
  const [applied, setApplied] = useState<AppliedRep03Filters | null>(null);
  const [_sort, setSort] = useState<ActiveSort>({
    accessor: null,
    direction: undefined,
  });
  const query = useRep03({
    reviewerId: applied?.reviewerId ?? null,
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
  const chartData = rep03ChartData(rows);

  return (
    <ReportView
      report={report}
      state={state}
      filters={<ReviewerReportFilters onApply={(filters) => setApplied(filters)} />}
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
              setSort({ accessor: accessor as keyof Rep03Result | null, direction })
            }
          />
        </div>
      )}
    </ReportView>
  );
}
