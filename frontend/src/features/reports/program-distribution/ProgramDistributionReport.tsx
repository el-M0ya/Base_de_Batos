import { useMemo, useRef, useState } from 'react';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import { intensityKey } from '../../../shared/i18n/intensityName';
import { messages } from '../../../shared/i18n/messages';
import type { ProgramDistributionRow } from '../api/types';
import { useProgramDistributions } from '../api/useReportsData';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { ReportView, type ReportViewState } from '../components/ReportView';
import type { ReportDefinition } from '../components/reportsRegistry';
import { ProgramDistributionCard } from './ProgramDistributionCard';
import { ProgramPicker } from './ProgramPicker';
import {
  addProgram,
  defaultSelection,
  removeProgram,
  sortPrograms,
  toPdfRows,
  toProgramDistributions,
  type ProgramDistribution,
  type ProgramDistributionPdfRow,
  type ProgramSortKey,
} from './programDistributionData';
import styles from './ProgramDistributionReport.module.css';

const t = messages.reports.programDistribution;
const EMPTY_ROWS: ProgramDistributionRow[] = [];
const SORT_KEYS: readonly ProgramSortKey[] = ['programName', 'routineCount', 'exerciseCount'];

const pdfColumns: { header: string; accessor: keyof ProgramDistributionPdfRow }[] = [
  { header: t.pdfColumns.program, accessor: 'program' },
  { header: t.pdfColumns.muscleGroup, accessor: 'muscleGroup' },
  { header: t.pdfColumns.intensity, accessor: 'intensity' },
  { header: t.pdfColumns.exercises, accessor: 'exercises' },
  { header: t.pdfColumns.routines, accessor: 'routines' },
];

/** Intensity as the cards write it ("Alta"), for the PDF table. */
function intensityText(value: string | null): string {
  const key = value === null ? undefined : intensityKey(value);
  return key === undefined ? messages.common.emptyValue : t.intensityLevels[key];
}

interface SortState {
  key: ProgramSortKey;
  direction: 'asc' | 'desc';
}

/**
 * REP-05 "Comparación de rutinas entre programas" (RF-39, #291): the user picks
 * two to four programs and sees one card per program with its approved
 * routines, exercises by intensity and by muscle group, and the balance line.
 *
 * @remarks
 * Container: the only place with data hooks and state. The filter bar is
 * rendered from the first frame (disabled while loading) so it never moves.
 * The first two programs by name, preferring ones with approved routines, are
 * compared until the user changes the selection.
 */
export function ProgramDistributionReport({ report }: { report: ReportDefinition }) {
  const query = useProgramDistributions();
  const rows = query.data ?? EMPTY_ROWS;
  const programs = useMemo(() => toProgramDistributions(rows), [rows]);
  // `null` until the user adds or removes a program.
  const [chosen, setChosen] = useState<number[] | null>(null);
  const [sort, setSort] = useState<SortState>({ key: 'programName', direction: 'asc' });
  const cardsRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => chosen ?? defaultSelection(programs), [chosen, programs]);
  const compared = useMemo(
    () =>
      sortPrograms(
        programs.filter((program) => selected.includes(program.programId)),
        sort.key,
        sort.direction,
      ),
    [programs, selected, sort],
  );

  let state: ReportViewState = 'ready';
  if (query.isPending) state = 'loading';
  else if (query.isError) state = 'error';
  else if (programs.length === 0) state = 'empty';

  async function buildExport(withChart: boolean): Promise<PdfExportOptions> {
    const names = compared.map((program) => program.programName).join(', ');
    const options: PdfExportOptions = {
      title: report.title,
      fileName: t.pdfFileName,
      subtitle: `${t.pdfSubtitle} · ${t.pdfProgramsSubtitle(names)}`,
      table: buildPdfTable(
        pdfColumns,
        toPdfRows(rows, compared, { noRoutines: t.noApprovedRoutines, intensity: intensityText }),
      ),
    };
    if (withChart && cardsRef.current !== null) {
      options.chartImage = await captureChartAsPng(cardsRef.current);
    }
    return options;
  }

  return (
    <ReportView
      report={report}
      state={state}
      onRetry={() => void query.refetch()}
      filters={
        <ProgramPicker
          programs={programs.map((program) => ({
            id: program.programId,
            name: program.programName,
          }))}
          selected={selected}
          isLoading={query.isPending}
          onAdd={(id) => setChosen(addProgram(selected, id))}
          onRemove={(id) => setChosen(removeProgram(selected, id))}
        />
      }
      {...(compared.length > 0
        ? {
            getExport: () => buildExport(true),
            getExportWithoutChart: () => buildExport(false),
          }
        : {})}
    >
      {compared.length === 0 ? (
        <EmptyState
          title={t.noProgramsSelectedTitle}
          description={t.noProgramsSelectedDescription}
        />
      ) : (
        <div className={styles.results}>
          <ReportResultsHeader
            count={compared.length}
            sortOptions={SORT_KEYS.map((key) => ({ value: key, label: t.sortOptions[key] }))}
            activeSort={sort.key}
            direction={sort.direction}
            onSortChange={(value) => {
              const key = value as ProgramSortKey;
              setSort({ key, direction: key === 'programName' ? 'asc' : 'desc' });
            }}
            onDirectionChange={() =>
              setSort((current) => ({
                ...current,
                direction: current.direction === 'asc' ? 'desc' : 'asc',
              }))
            }
          />
          <div ref={cardsRef}>
            <ReportCardList<ProgramDistribution>
              items={compared}
              ariaLabel={t.cardsLabel}
              className={styles.cards ?? ''}
              getKey={(program) => program.programId}
              renderItem={({ item }) => <ProgramDistributionCard program={item} />}
            />
          </div>
        </div>
      )}
    </ReportView>
  );
}
