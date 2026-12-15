import type { Rep01Result } from '../api/types';
import { useRep01 } from '../api/useReports';
import { groupRep01ByIntensity } from './rep01Data';
import { ProgramReportFilters } from './ReportFilters';
import { ReportDetailView } from './ReportDetailView';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';

const t = messages.reports.rep01;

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
    format: (value) => (Array.isArray(value) ? value.join(', ') : String(value ?? '')),
  },
];

/** Standalone presentational container for REP-01. */
export function Rep01View() {
  return (
    <ReportDetailView<
      Rep01Result,
      { programId: number; startDate: string | undefined; endDate: string | undefined },
      typeof messages.reports.rep01
    >
      config={{
        code: 'rep-01',
        useQuery: useRep01,
        Filters: ProgramReportFilters,
        columns,
        getChartData: groupRep01ByIntensity,
        initialSort: { accessor: 'trainerName', direction: 'asc' },
        t,
        buildPdfSubtitle: (
          applied: {
            programId: number;
            startDate: string | undefined;
            endDate: string | undefined;
          } | null,
          t: typeof messages.reports.rep01,
        ): string[] => {
          const parts = [`${t.pdfProgramLabel}: ${applied?.programId ?? ''}`];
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
          trainerOptions: {
            data: { id: number; name: string }[] | undefined;
            isLoading: boolean;
            isError: boolean;
          },
        ): {
          programId: number;
          startDate: string | undefined;
          endDate: string | undefined;
        } | null => {
          if (!user) return null;

          let programs: { id: string; name: string }[] = [];
          if (user.role === 'administrator' && adminOptions.data?.programs) {
            programs = adminOptions.data.programs.map((p) => ({ id: p.id, name: p.name }));
          } else if (user.role === 'trainer' && trainerOptions.data) {
            programs = trainerOptions.data.map((p) => ({ id: String(p.id), name: p.name }));
          }

          if (programs.length === 0) return null;

          programs.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));

          const firstProgram = programs[0];
          if (!firstProgram) return null;

          return { programId: Number(firstProgram.id), startDate: undefined, endDate: undefined };
        },
      }}
    />
  );
}
