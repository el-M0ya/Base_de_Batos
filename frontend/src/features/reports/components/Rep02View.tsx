import type { Rep02Result } from '../api/types';
import { useRep02 } from '../api/useReports';
import { rep02ChartData } from './rep02Data';
import { ProgramReportFilters } from './ReportFilters';
import { ReportDetailView } from './ReportDetailView';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';

const t = messages.reports.rep02;

const columns: ColumnDef<Rep02Result>[] = [
  { accessor: 'exerciseName', header: t.columns.exerciseName },
  { accessor: 'routineIntensity', header: t.columns.routineIntensity },
  { accessor: 'muscleGroupName', header: t.columns.muscleGroupName },
  { accessor: 'usageCount', header: t.columns.usageCount },
];

/** Standalone presentational container for REP-02. */
export function Rep02View() {
  return (
    <ReportDetailView<
      Rep02Result,
      { programId: number; startDate: string | undefined; endDate: string | undefined },
      typeof messages.reports.rep02
    >
      config={{
        code: 'rep-02',
        useQuery: useRep02,
        Filters: ProgramReportFilters,
        columns,
        getChartData: rep02ChartData,
        initialSort: { accessor: 'exerciseName', direction: 'asc' },
        t,
        buildPdfSubtitle: (
          applied: {
            programId: number;
            startDate: string | undefined;
            endDate: string | undefined;
          } | null,
          t: typeof messages.reports.rep02,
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
