import { useMemo, useRef, useState } from 'react';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { formatDate } from '../../../shared/i18n/formatDate';
import { formatPercent } from '../../../shared/i18n/formatPercent';
import { intensityName } from '../../../shared/i18n/intensityName';
import { messages } from '../../../shared/i18n/messages';
import { useRoutineOptions, useRoutinePerformance } from '../api/useReportsData';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import { ClientPerformanceCard } from './ClientPerformanceCard';
import { CompletionComparison } from './CompletionComparison';
import { RoutineSummaryCard } from './RoutineSummaryCard';
import {
  approvedRoutineOptions,
  comparisonClients,
  sortClientPerformances,
  summarizePerformance,
  toClientPerformances,
  toPdfRows,
  routineExerciseNames,
  type ClientPerformance,
  type ClientSortKey,
  type RoutinePerformancePdfRow,
} from './routinePerformanceData';
import styles from './StaffRoutinePerformance.module.css';

const t = messages.reports.routinePerformance;

/** A program the user may consult. */
export interface ReportProgram {
  id: number;
  name: string;
}

/** Program list as the role-specific container loaded it. */
export interface ProgramsSource {
  programs: readonly ReportProgram[];
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

interface SortState {
  key: ClientSortKey;
  direction: 'asc' | 'desc';
}

const SORT_KEYS: readonly ClientSortKey[] = [
  'completionRate',
  'clientName',
  'sessionCount',
  'completedSessionCount',
];

const pdfColumns: { header: string; accessor: keyof RoutinePerformancePdfRow }[] = [
  { header: t.pdfColumns.client, accessor: 'client' },
  { header: t.pdfColumns.sessions, accessor: 'sessions' },
  { header: t.pdfColumns.completed, accessor: 'completed' },
  { header: t.pdfColumns.completion, accessor: 'completion' },
];

/**
 * REP-04 for administrators and trainers: program and routine selects, the
 * routine card, four tiles, the completion comparison and one card per client.
 *
 * @remarks
 * There is one `ReportView` whose filter bar stays in place: loading, errors
 * and empty lists of programs, routines and results show in the results
 * area or as the select's disabled placeholder, never by swapping the page.
 * Picking a routine loads it at once (no dates, so no "Aplicar").
 */
export function StaffRoutinePerformance({
  report,
  source,
}: {
  report: ReportDefinition;
  source: ProgramsSource;
}) {
  const [pickedProgramId, setPickedProgramId] = useState<number | null>(null);
  const [pickedRoutine, setPickedRoutine] = useState<{
    programId: number;
    routineId: number;
  } | null>(null);
  const [sort, setSort] = useState<SortState>({ key: 'completionRate', direction: 'desc' });
  const chartRef = useRef<HTMLElement>(null);

  const programs = source.programs;
  const program =
    programs.find((candidate) => candidate.id === pickedProgramId) ?? programs[0] ?? null;

  const routinesQuery = useRoutineOptions(program?.id ?? null);
  const routines = useMemo(
    () => approvedRoutineOptions(routinesQuery.data ?? []),
    [routinesQuery.data],
  );
  const routine =
    routines.find(
      (candidate) =>
        pickedRoutine !== null &&
        pickedRoutine.programId === program?.id &&
        candidate.routineId === pickedRoutine.routineId,
    ) ??
    routines[0] ??
    null;

  const performanceQuery = useRoutinePerformance(
    routine === null ? undefined : String(routine.routineId),
  );
  const rows = useMemo(() => performanceQuery.data ?? [], [performanceQuery.data]);
  const clients = useMemo(() => toClientPerformances(rows), [rows]);
  const sortedClients = useMemo(
    () => sortClientPerformances(clients, sort.key, sort.direction),
    [clients, sort],
  );
  const summary = summarizePerformance(clients);

  let state: ReportViewState;
  let onRetry: (() => void) | undefined;
  if (source.isPending) state = 'loading';
  else if (source.isError) [state, onRetry] = ['error', source.refetch];
  else if (programs.length === 0 || routinesQuery.isSuccess) state = 'ready';
  else if (routinesQuery.isError) [state, onRetry] = ['error', () => void routinesQuery.refetch()];
  else state = 'loading';
  if (state === 'ready' && routine !== null) {
    if (performanceQuery.isError)
      [state, onRetry] = ['error', () => void performanceQuery.refetch()];
    else if (!performanceQuery.isSuccess) state = 'loading';
  }

  const routineSelectDisabled = routinesQuery.isPending || routines.length === 0;
  const routinePlaceholder =
    program === null
      ? t.noProgramsPlaceholder
      : routinesQuery.isPending
        ? t.loadingRoutinesPlaceholder
        : routines.length === 0
          ? t.noApprovedRoutinesPlaceholder
          : undefined;

  const filters = (
    <div className={styles.filters}>
      <SelectField
        label={t.programLabel}
        options={programs.map((option) => ({ value: String(option.id), label: option.name }))}
        value={program === null ? '' : String(program.id)}
        placeholder={
          source.isPending
            ? t.loadingProgramsPlaceholder
            : programs.length === 0
              ? t.noProgramsPlaceholder
              : undefined
        }
        disabled={programs.length === 0}
        onChange={(event) => setPickedProgramId(Number(event.target.value))}
      />
      <SelectField
        label={t.routineLabel}
        options={routines.map((option) => ({
          value: String(option.routineId),
          label: t.routineOptionLabel(option.routineName, formatDate(option.creationDate)),
        }))}
        value={routine === null ? '' : String(routine.routineId)}
        placeholder={routinePlaceholder}
        disabled={routineSelectDisabled}
        onChange={(event) => {
          if (program !== null) {
            setPickedRoutine({ programId: program.id, routineId: Number(event.target.value) });
          }
        }}
      />
    </div>
  );

  async function buildExport(withChart: boolean): Promise<PdfExportOptions> {
    const subtitle = [
      program?.name ?? '',
      routine?.routineName ?? '',
      intensityName(routine?.intensityLevel ?? null),
    ].join(' · ');
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle,
      table: buildPdfTable(pdfColumns, toPdfRows(sortedClients, t.pdfNoSessions)),
    };
    if (withChart && chartRef.current !== null) {
      options.chartImage = await captureChartAsPng(chartRef.current);
    }
    return options;
  }

  const canExport = state === 'ready' && routine !== null && clients.length > 0;

  return (
    <ReportView
      report={report}
      state={state}
      filters={filters}
      {...(canExport
        ? {
            getExport: () => buildExport(true),
            getExportWithoutChart: () => buildExport(false),
          }
        : {})}
      {...(onRetry !== undefined ? { onRetry } : {})}
    >
      {program === null ? (
        <EmptyState title={t.noProgramsTitle} description={t.noProgramsDescription} />
      ) : routine === null ? (
        <EmptyState
          title={t.noApprovedRoutinesTitle}
          description={t.noApprovedRoutinesDescription}
        />
      ) : (
        <div className={styles.results}>
          <RoutineSummaryCard
            eyebrow={program.name}
            routineName={routine.routineName}
            programId={program.id}
            intensity={routine.intensityLevel}
            exerciseCount={routine.exerciseCount}
            exerciseNames={routineExerciseNames(rows)}
          />
          {clients.length === 0 ? (
            <EmptyState title={t.noClientsTitle} description={t.noClientsDescription} />
          ) : (
            <>
              <dl className={styles.tiles}>
                <Tile label={t.tiles.clients} value={String(summary.clients)} />
                <Tile label={t.tiles.sessions} value={String(summary.sessions)} />
                <Tile
                  label={t.tiles.averageCompletion}
                  value={formatPercent(summary.averageRate)}
                />
                <Tile label={t.tiles.withoutSessions} value={String(summary.withoutSessions)} />
              </dl>
              <CompletionComparison
                ref={chartRef}
                clients={comparisonClients(clients)}
                averageRate={summary.averageRate}
              />
              <ReportResultsHeader
                count={clients.length}
                sortOptions={SORT_KEYS.map((key) => ({ value: key, label: t.sortOptions[key] }))}
                activeSort={sort.key}
                direction={sort.direction}
                onSortChange={(value) => {
                  const key = value as ClientSortKey;
                  setSort({ key, direction: key === 'clientName' ? 'asc' : 'desc' });
                }}
                onDirectionChange={() =>
                  setSort((current) => ({
                    ...current,
                    direction: current.direction === 'asc' ? 'desc' : 'asc',
                  }))
                }
              />
              <ReportCardList<ClientPerformance>
                items={sortedClients}
                ariaLabel={t.clientsLabel}
                getKey={(item) => item.clientId}
                renderItem={({ item }) => <ClientPerformanceCard client={item} />}
              />
            </>
          )}
        </div>
      )}
    </ReportView>
  );
}

/** One summary figure. */
function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <dt className={styles.tileLabel}>{label}</dt>
      <dd className={styles.tileValue}>{value}</dd>
    </div>
  );
}
