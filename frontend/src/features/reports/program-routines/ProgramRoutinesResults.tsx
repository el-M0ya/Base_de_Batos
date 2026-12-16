import { DashboardStat } from '../../../shared/components/dashboard/DashboardStat';
import { ReportCardList } from '../components/ReportCardList';
import { ReportResultsHeader } from '../components/ReportResultsHeader';
import { SegmentedBar } from '../components/SegmentedBar';
import type { Rep01Result } from '../api/types';
import { ProgramRoutineCard } from './ProgramRoutineCard';
import type { IntensitySegment, SummaryData } from './programRoutinesData';
import styles from './ProgramRoutinesResults.module.css';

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
  /** Ref for the chart section, used for PDF export. */
  chartRef?: React.RefObject<HTMLDivElement | null>;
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
  chartRef,
}: ProgramRoutinesResultsProps) {
  const sortOptions = [
    { value: 'creationDate', label: 'Fecha (más reciente)' },
    { value: 'trainerName', label: 'Entrenador (A–Z)' },
    { value: 'status', label: 'Estado' },
    { value: 'intensityLevel', label: 'Intensidad (Baja → Alta)' },
    { value: 'totalExercises', label: 'Nº ejercicios' },
    { value: 'strengthRatio', label: '% Fuerza' },
    { value: 'cardioRatio', label: '% Cardio' },
    { value: 'flexibilityRatio', label: '% Flexibilidad' },
  ];

  const muscleGroupNames = Array.from(muscleGroupMap.values());

  return (
    <div className={styles.container}>
      <section className={styles.summary} aria-labelledby="summary-heading">
        <h2 id="summary-heading" className={styles.visuallyHidden}>
          Resumen
        </h2>
        <div className={styles.summaryGrid}>
          <DashboardStat label="Total rutinas" value={summary.total} />
          <DashboardStat label="Entrenadores" value={summary.distinctTrainers} />
          <DashboardStat label="Promedio ejercicios" value={summary.avgExercises} />
          <DashboardStat
            label={`${summary.approved} / ${summary.total} aprobadas`}
            value={summary.approved}
          />
        </div>
      </section>

      <section ref={chartRef} className={styles.intensityChart} aria-labelledby="intensity-heading">
        <h2 id="intensity-heading" className={styles.chartTitle}>
          Distribución por intensidad
        </h2>
        <SegmentedBar
          ariaLabel="Cantidad de rutinas por nivel de intensidad"
          segments={intensitySegments}
        />
      </section>

      <ReportResultsHeader
        count={rows.length}
        sortOptions={sortOptions}
        activeSort={sort.accessor}
        direction={sort.direction}
        onSortChange={onSortChange}
        onDirectionChange={onDirectionChange}
      />

      <ReportCardList<Rep01Result>
        items={rows}
        ariaLabel="Rutinas generadas"
        renderItem={({ item, key }) => (
          <ProgramRoutineCard
            key={key}
            routine={item}
            programId={programId}
            muscleGroupNames={muscleGroupNames}
          />
        )}
      />
    </div>
  );
}
