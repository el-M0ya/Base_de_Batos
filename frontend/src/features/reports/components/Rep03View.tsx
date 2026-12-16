import type { Rep03Result } from '../api/types';
import { useRep03 } from '../api/useReports';
import { rep03ChartData } from './rep03Data';
import { ReviewerReportFilters } from './ReportFilters';
import { ReportDetailView } from './ReportDetailView';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';

const t = messages.reports.rep03;

const columns: ColumnDef<Rep03Result>[] = [
  { accessor: 'idRoutine', header: t.columns.idRoutine },
  { accessor: 'reviewerName', header: t.columns.reviewerName },
  { accessor: 'validationDate', header: t.columns.validationDate },
  { accessor: 'decision', header: t.columns.decision },
  { accessor: 'observations', header: t.columns.observations },
];

/** Standalone presentational container for REP-03. */
export function Rep03View() {
  return (
    <ReportDetailView<
      Rep03Result,
      { reviewerId: string | number; startDate: string | undefined; endDate: string | undefined },
      typeof messages.reports.rep03
    >
      config={{
        code: 'rep-03',
        useQuery: useRep03,
        Filters: ReviewerReportFilters,
        columns,
        getChartData: rep03ChartData,
        initialSort: { accessor: 'validationDate', direction: 'desc' },
        t,
        buildPdfSubtitle: (
          applied: {
            reviewerId: string | number;
            startDate: string | undefined;
            endDate: string | undefined;
          } | null,
          t: typeof messages.reports.rep03,
        ): string[] => {
          const parts = [`${t.pdfReviewerLabel}: ${applied?.reviewerId ?? ''}`];
          if (applied?.startDate) parts.push(`${t.datePrefix} ${applied.startDate}`);
          if (applied?.endDate) parts.push(`${t.dateUntil} ${applied.endDate}`);
          return parts;
        },
        canView: (user: { role: UserRole; id: string | number } | null): boolean => {
          if (user === null) return false;
          return user.role === 'administrator' || user.role === 'trainer';
        },
        autoApply: (
          user: { role: UserRole; id: string | number } | null,
          adminOptions: {
            data:
              | {
                  programs?: { id: string; name: string }[];
                  trainers?: { id: string; name: string }[];
                }
              | undefined;
            isLoading: boolean;
            isError: boolean;
          },
          trainerOptions: {
            data: { id: number; name: string }[] | undefined;
            isLoading: boolean;
            isError: boolean;
          },
        ): {
          reviewerId: number;
          startDate: string | undefined;
          endDate: string | undefined;
        } | null => {
          if (!user) return null;

          let reviewers: { id: string; name: string }[] = [];
          if (user.role === 'administrator' && adminOptions.data?.trainers) {
            reviewers = adminOptions.data.trainers.map((t) => ({ id: t.id, name: t.name }));
          } else if (user.role === 'trainer' && trainerOptions.data) {
            reviewers = trainerOptions.data.map((t) => ({ id: String(t.id), name: t.name }));
          }

          if (reviewers.length === 0) return null;

          reviewers.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

          const firstReviewer = reviewers[0];
          if (!firstReviewer) return null;

          return { reviewerId: Number(firstReviewer.id), startDate: undefined, endDate: undefined };
        },
      }}
    />
  );
}
