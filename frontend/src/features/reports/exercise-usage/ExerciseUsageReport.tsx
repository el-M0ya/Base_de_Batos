import { useState, useRef, useCallback } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import { exportToPdf, type PdfExportOptions } from '../../../shared/export/exportToPdf';
import { messages } from '../../../shared/i18n/messages';
import { formatDate } from '../../../shared/i18n/formatDate';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import type { Rep02Result } from '../api/types';
import { useRep02 } from '../api/useReports';
import { findReport } from '../components/reportsRegistry';
import { ProgramReportFilters } from '../components/ReportFilters';
import { ChoiceChips, type ChoiceChipOption } from '../../../shared/components/forms/ChoiceChips';
import { ExerciseUsageResults } from './ExerciseUsageResults';
import { ReportView } from '../components/ReportView';
import { computeExerciseUsage, DEFAULT_SORT, type ExerciseUsageComputed, type ExerciseUsageSort } from './exerciseUsageData';
import styles from './ExerciseUsageReport.module.css';

const t = messages.reports.rep02;

interface AppliedRep02Filters {
  programId: number;
  startDate: string | undefined;
  endDate: string | undefined;
}

/** Standalone view for the rebuilt REP-02 "Ejercicios más utilizados". */
export function ExerciseUsageReport() {
  const { user } = useAuth();
  const report = findReport('rep-02');
  const [applied, setApplied] = useState<AppliedRep02Filters | null>(null);
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string>('all');
  const [sort, setSort] = useState<ExerciseUsageSort>(DEFAULT_SORT);
  const [expanded, setExpanded] = useState(false);
  // Ref for the distribution panel (for PDF chart capture)
  const distributionPanelRef = useRef<HTMLDivElement>(null);
  const chartCaptureRef = useRef<HTMLDivElement>(null);

  const query = useRep02({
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

  const reportTitle = report.title;

  let state: 'loading' | 'error' | 'empty' | 'ready';
  if (query.isLoading) state = 'loading';
  else if (query.isError) state = 'error';
  else if (applied === null || query.data === undefined || query.data.length === 0) state = 'empty';
  else state = 'ready';

  const rows = query.data ?? [];

  // Compute all derived data (ranking, totals, percentages, chips, pdfRows)
  const computed: ExerciseUsageComputed = computeExerciseUsage(rows, selectedMuscleGroup, sort);

  const handleApplyFilters = useCallback((filters: AppliedRep02Filters) => {
    setApplied(filters);
    // Reset client-side filters when server filters change
    setSelectedMuscleGroup('all');
    setSort(DEFAULT_SORT);
    setExpanded(false);
  }, []);

  const handleSortChange = useCallback((newSort: ExerciseUsageSort) => {
    setSort(newSort);
  }, []);

  const handleToggleExpand = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  // Build PDF export options
  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = [
      `${t.pdfProgramLabel}: ${applied?.programId ?? ''}`,
    ];
    if (applied?.startDate) subtitleParts.push(`Desde ${formatDate(applied.startDate)}`);
    if (applied?.endDate) subtitleParts.push(`Hasta ${formatDate(applied.endDate)}`);
    if (selectedMuscleGroup !== 'all') {
      const chip = computed.muscleGroupChips.find((c) => c.value === selectedMuscleGroup);
      if (chip) subtitleParts.push(chip.label);
    }

    const options: PdfExportOptions = {
      title: reportTitle,
      fileName: t.pdfFileName,
      subtitle: subtitleParts.join(' · '),
      table: buildPdfTable(
        [
          { accessor: 'rank', header: 'Nº' },
          { accessor: 'exerciseName', header: t.columns.exerciseName },
          { accessor: 'muscleGroupName', header: t.columns.muscleGroupName },
          { accessor: 'routineIntensity', header: t.columns.routineIntensity },
          { accessor: 'usageCount', header: t.columns.usageCount },
        ],
        computed.pdfRows,
      ),
    };

    if (withChart && distributionPanelRef.current !== null) {
      try {
        options.chartImage = await captureChartAsPng(distributionPanelRef.current);
      } catch {
        // Chart capture failed; will fall back to table-only export
      }
    }
    return options;
  }

  async function getExport(): Promise<PdfExportOptions> {
    return buildExportOptions(true);
  }

  async function getExportWithoutChart(): Promise<PdfExportOptions> {
    return buildExportOptions(false);
  }

  return (
    <ReportView
      report={report}
      state={state}
      filters={
        <>
          <ProgramReportFilters onApply={handleApplyFilters} />
          {state === 'ready' && (
            <div className={styles.chipFilter} aria-label="Filtro de grupo muscular">
              <ChoiceChips
                legend={t.muscleGroupFilterLabel}
                hideLegend
                options={computed.muscleGroupChips}
                value={selectedMuscleGroup}
                onChange={setSelectedMuscleGroup}
              />
            </div>
          )}
        </>
      }
      getExport={getExport}
      getExportWithoutChart={getExportWithoutChart}
      onRetry={() => void query.refetch()}
    >
      {state === 'ready' && (
        <div className={styles.content} ref={chartCaptureRef}>
          <ExerciseUsageResults
            computed={computed}
            sort={sort}
            onSortChange={handleSortChange}
            chartRef={distributionPanelRef}
            expanded={expanded}
            onToggleExpand={handleToggleExpand}
          />
        </div>
      )}
    </ReportView>
  );
}