import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import { useRep01 } from '../api/useReports';
import { findReport } from '../components/reportsRegistry';
import { ProgramReportFilters } from '../components/ReportFilters';
import { ReportView, type ReportViewState } from '../components/ReportView';
import { useReportSort } from '../components/useReportSort';
import { useMuscleGroups } from '../../../shared/hooks/useMuscleGroups';
import { useAdminReportOptions, useTrainerReportPrograms } from '../api/useReportOptions';
import { ProgramRoutinesResults } from './ProgramRoutinesResults';
import type { Rep01Result } from '../api/types';
import type { PdfRow } from './programRoutinesData';
import {
  computeSummary,
  intensitySegments,
  getRep01SortValue,
  toPdfRows,
} from './programRoutinesData';

const t = messages.reports.rep01;

interface AppliedFilters {
  programId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

interface ProgramOption {
  id: string;
  name: string;
}

/** Core logic shared by admin and trainer containers. */
function ProgramRoutinesCore({
  user,
  programOptionsQuery,
  muscleGroupsQuery,
}: {
  user: { role: UserRole; id: string } | null;
  programOptionsQuery: {
    data: { programs?: ProgramOption[] } | { id: number; name: string }[] | undefined;
    isLoading: boolean;
    isError: boolean;
  };
  muscleGroupsQuery: ReturnType<typeof useMuscleGroups>;
}) {
  const [applied, setApplied] = useState<AppliedFilters | null>(null);
  const [hasAutoApplied, setHasAutoApplied] = useState(false);
  const report = findReport('rep-01');

  // Normalize program options from both query shapes
  const availablePrograms = useMemo((): ProgramOption[] => {
    if (user?.role === 'administrator') {
      return (
        (programOptionsQuery.data as { programs?: ProgramOption[] } | undefined)?.programs?.map(
          (p) => ({
            id: p.id,
            name: p.name,
          }),
        ) ?? []
      );
    }
    return (
      (programOptionsQuery.data as { id: number; name: string }[] | undefined)?.map((p) => ({
        id: String(p.id),
        name: p.name,
      })) ?? []
    );
  }, [user?.role, programOptionsQuery.data]);

  // Muscle group map (MuscleGroup.id is string, coveredMuscleGroupIds is number[])
  const muscleGroupMap = useMemo(() => {
    const map = new Map<string, string>();
    muscleGroupsQuery.data?.forEach((mg) => map.set(mg.id, mg.name));
    return map;
  }, [muscleGroupsQuery.data]);

  // Routine query with current filters
  const filteredRoutineQuery = useRep01({
    programId: applied?.programId ?? null,
    startDate: applied?.startDate,
    endDate: applied?.endDate,
  });

  // Auto-apply effect (runs once after options load)
  useEffect(() => {
    if (hasAutoApplied) return;
    if (programOptionsQuery.isLoading || programOptionsQuery.isError) return;
    if (availablePrograms.length === 0) return;

    const first = [...availablePrograms].sort((a, b) =>
      a.name.localeCompare(b.name, 'es-ES', { sensitivity: 'base' }),
    )[0];
    if (!first) return;

    setTimeout(() => {
      setApplied({ programId: Number(first.id), startDate: undefined, endDate: undefined });
      setHasAutoApplied(true);
    }, 0);
  }, [
    hasAutoApplied,
    programOptionsQuery.isLoading,
    programOptionsQuery.isError,
    availablePrograms,
  ]);

  // useReportSort with semantic intensity ordering
  const { sortedRows, accessor, direction, setAccessor, toggleDirection } = useReportSort(
    filteredRoutineQuery.data ?? [],
    {
      initialAccessor: 'creationDate',
      initialDirection: 'desc',
      getSortValue: getRep01SortValue,
    },
  );

  // Derived summary and segments from sorted rows
  const summary = computeSummary(sortedRows);
  const segments = intensitySegments(sortedRows);

  // State derivation for ReportView
  let state: ReportViewState;
  if (programOptionsQuery.isLoading) state = 'loading';
  else if (programOptionsQuery.isError) state = 'error';
  else if (availablePrograms.length === 0) state = 'idle';
  else if (filteredRoutineQuery.isLoading) state = 'loading';
  else if (filteredRoutineQuery.isError) state = 'error';
  else if (applied === null) state = 'idle';
  else if (!filteredRoutineQuery.data?.length) state = 'empty';
  else state = 'ready';

  // Program name for display
  const programName =
    availablePrograms.find((p) => Number(p.id) === applied?.programId)?.name ?? '';

  // PDF columns
  const pdfColumns = [
    { header: 'Rutina', accessor: 'routine' as keyof PdfRow },
    { header: 'Entrenador', accessor: 'trainer' as keyof PdfRow },
    { header: 'Fecha', accessor: 'date' as keyof PdfRow },
    { header: 'Estado', accessor: 'status' as keyof PdfRow },
    { header: 'Intensidad', accessor: 'intensity' as keyof PdfRow },
    { header: 'Ejercicios', accessor: 'exercises' as keyof PdfRow },
    { header: 'Fuerza', accessor: 'strength' as keyof PdfRow },
    { header: 'Cardio', accessor: 'cardio' as keyof PdfRow },
    { header: 'Flexibilidad', accessor: 'flexibility' as keyof PdfRow },
    { header: 'Grupos musculares', accessor: 'muscleGroups' as keyof PdfRow },
  ];

  const chartWrapperRef = useRef<HTMLDivElement>(null);
  const reportTitle = report?.title ?? 'Rutinas generadas por programa';

  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = [`${t.pdfProgramLabel}: ${programName}`];
    if (applied?.startDate) subtitleParts.push(`Del ${formatDate(applied.startDate)}`);
    if (applied?.endDate) subtitleParts.push(`al ${formatDate(applied.endDate)}`);
    const dateRange: { start?: string; end?: string } = {};
    if (applied?.startDate) dateRange.start = applied.startDate;
    if (applied?.endDate) dateRange.end = applied.endDate;
    const options: PdfExportOptions = {
      title: reportTitle,
      fileName: t.pdfFileName,
      subtitle: subtitleParts.join(' · '),
      table: buildPdfTable(
        pdfColumns,
        toPdfRows(sortedRows, muscleGroupMap, programName, dateRange),
      ),
    };
    if (withChart && chartWrapperRef.current) {
      options.chartImage = await captureChartAsPng(chartWrapperRef.current);
    }
    return options;
  }

  async function getExport(): Promise<PdfExportOptions> {
    return buildExportOptions(true);
  }

  async function getExportWithoutChart(): Promise<PdfExportOptions> {
    return buildExportOptions(false);
  }

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  if (user === null || !['administrator', 'trainer'].includes(user.role)) {
    return <Alert>{messages.auth.notAuthorized}</Alert>;
  }

  return (
    <ReportView
      report={report}
      state={state}
      filters={<ProgramReportFilters onApply={setApplied} />}
      getExport={getExport}
      getExportWithoutChart={getExportWithoutChart}
      onRetry={() => void filteredRoutineQuery.refetch()}
    >
      {state === 'ready' && (
        <div ref={chartWrapperRef} className="program-routines-report-content">
          <ProgramRoutinesResults
            rows={sortedRows}
            programName={programName}
            programId={applied!.programId}
            muscleGroupMap={muscleGroupMap}
            sort={{ accessor, direction }}
            onSortChange={(value: string) => setAccessor(value as keyof Rep01Result)}
            onDirectionChange={toggleDirection}
            summary={summary}
            intensitySegments={segments}
          />
        </div>
      )}
    </ReportView>
  );
}

/** Administrator container for REP-01. */
export function ProgramRoutinesReportAdmin() {
  const { user } = useAuth();
  const programOptionsQuery = useAdminReportOptions();
  const muscleGroupsQuery = useMuscleGroups();

  return (
    <ProgramRoutinesCore
      user={user}
      programOptionsQuery={programOptionsQuery}
      muscleGroupsQuery={muscleGroupsQuery}
    />
  );
}

/** Trainer container for REP-01. */
export function ProgramRoutinesReportTrainer() {
  const { user } = useAuth();
  const programOptionsQuery = useTrainerReportPrograms();
  const muscleGroupsQuery = useMuscleGroups();

  return (
    <ProgramRoutinesCore
      user={user}
      programOptionsQuery={programOptionsQuery}
      muscleGroupsQuery={muscleGroupsQuery}
    />
  );
}
