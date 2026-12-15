import type { Rep03Result } from '../api/types';
import { useRep03 } from '../api/useReports';
import { rep03ChartData, translateRep03Decision } from './rep03Data';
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
  {
    accessor: 'decision',
    header: t.columns.decision,
    render: (row) => translateRep03Decision(row.decision),
    format: (value) => translateRep03Decision(String(value ?? '')),
  },
  {
    accessor: 'observations',
    header: t.columns.observations,
    render: (row) => row.observations ?? t.noObservations,
    format: (value) => String(value ?? t.noObservations),
  },
];

/** Standalone view for REP-03. */
export function Rep03View() {
  return (
    <ReportDetailView<
      Rep03Result,
      { reviewerId: number; startDate: string | undefined; endDate: string | undefined },
      typeof messages.reports.rep03
    >
      config={{
        code: 'rep-03',
        useQuery: useRep03,
        Filters: ReviewerReportFilters,
        columns,
        getChartData: rep03ChartData,
        initialSort: { accessor: 'idRoutine', direction: 'asc' },
        t,
        buildPdfSubtitle: (
          applied: {
            reviewerId: number;
            startDate: string | undefined;
            endDate: string | undefined;
          } | null,
          t: typeof messages.reports.rep03,
        ): string[] => {
          const parts = [`${t.pdfReviewerLabel}: ${applied?.reviewerId ?? ''}`];
          if (applied?.startDate) parts.push(`Del ${applied.startDate}`);
          if (applied?.endDate) parts.push(`al ${applied.endDate}`);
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
          _trainerOptions: {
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

          // For administrators: select first active trainer
          if (user.role === 'administrator' && adminOptions.data?.trainers) {
            const trainers = adminOptions.data.trainers.map((tr) => ({ id: tr.id, name: tr.name }));
            if (trainers.length === 0) return null;

            trainers.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

            const firstTrainer = trainers[0];
            if (!firstTrainer) return null;

            return {
              reviewerId: Number(firstTrainer.id),
              startDate: undefined,
              endDate: undefined,
            };
          }

          // For trainers: use their own user id as reviewer id
          if (user.role === 'trainer') {
            const reviewerId = Number(user.id);
            if (!Number.isNaN(reviewerId) && reviewerId > 0) {
              return { reviewerId, startDate: undefined, endDate: undefined };
            }
          }

          return null;
        },
      }}
    />
  );
}
