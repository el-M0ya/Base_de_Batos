import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { messages } from '../../../shared/i18n/messages';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { SegmentedBar } from '../components/SegmentedBar';
import type { Rep01Result } from '../api/types';
import { ProgramRoutineCard } from './ProgramRoutineCard';
import { rep01SortOptions, type IntensitySegment, type SummaryData } from './programRoutinesData';
import styles from './ProgramRoutinesResults.module.css';

const t = messages.reports.rep01;

/** Props for the results section. */
export interface ProgramRoutinesResultsProps {
  rows: Rep01Result[];
  programName: string;
  programId: number;
  muscleGroupMap: Map<string, string>;
  sort: { accessor: string; direction: 'asc' | 'desc' };
  onSortChange: (value: string) => void;
  onDirectionChange: () => void;
  summary: SummaryData;
  intensitySegments: IntensitySegment[];
}

/**
 * Presentational results section for REP-01.
 *
 * Renders:
 * 1. Summary tiles (4 DashboardStat-like cards)
 * 2. SegmentedBar with intensity distribution
 * 3. ReportResultsHeader with 8 sort options
 * 4. ReportCardList of ProgramRoutineCard
 */
export function ProgramRoutinesResults({
  rows,
  programName: _programName,
  programId,
  muscleGroupMap,
  sort,
  onSortChange,
  onDirectionChange,
  summary,
  intensitySegments,
}: ProgramRoutinesResultsProps) {
  return (
    <div className={styles.container}>
      <section className={styles.summary} aria-labelledby="summary-heading">
        <h2 id="summary-heading" className={styles.visuallyHidden}>
          {t.summaryHeading}
        </h2>
        <div className={styles.summaryGrid}>
          <DashboardStat label={t.tiles.total} value={summary.total} />
          <DashboardStat label={t.tiles.trainers} value={summary.distinctTrainers} />
          <DashboardStat label={t.tiles.avgExercises} value={summary.avgExercises} />
          <DashboardStat label={summary.approvedLabel} value={summary.approved} />
        </div>
      </section>

      <section className={styles.intensityChart} aria-labelledby="intensity-heading">
        <h2 id="intensity-heading" className={styles.chartTitle}>
          {t.intensityHeading}
        </h2>
        <SegmentedBar ariaLabel={t.intensityAriaLabel} segments={intensitySegments} />
      </section>

      <ReportResultsHeader
        count={rows.length}
        sortOptions={rep01SortOptions}
        activeSort={sort.accessor}
        direction={sort.direction}
        onSortChange={onSortChange}
        onDirectionChange={onDirectionChange}
      />

      <ReportCardList<Rep01Result>
        items={rows}
        ariaLabel={t.cardListAriaLabel}
        getKey={(item) => item.idRoutine}
        renderItem={({ item }) => (
          <ProgramRoutineCard
            routine={item}
            programId={programId}
            muscleGroupMap={muscleGroupMap}
          />
        )}
      />
    </div>
  );
}
