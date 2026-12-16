import { useState, type ReactNode, type RefObject } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { UsageRankingItem } from './UsageRankingItem';
import { UsageDistributionPanel } from './UsageDistributionPanel';
import type {
  ExerciseUsageComputed,
  ExerciseUsageSort,
  ExerciseUsageSortAccessor,
} from './exerciseUsageData';
import styles from './ExerciseUsageResults.module.css';

interface ExerciseUsageResultsProps {
  /** Computed data from exerciseUsageData. */
  computed: ExerciseUsageComputed;
  /** Current sort state. */
  sort: ExerciseUsageSort;
  /** Callback when sort changes. */
  onSortChange: (sort: ExerciseUsageSort) => void;
  /** Ref for the distribution panel (for PDF capture). */
  chartRef: RefObject<HTMLDivElement | null>;
  /** Whether all items are expanded. */
  expanded: boolean;
  /** Callback to toggle expansion. */
  onToggleExpand: () => void;
}

const SORT_OPTIONS: { value: ExerciseUsageSortAccessor; label: string }[] = [
  { value: 'usageCount', label: 'Usos' },
  { value: 'exerciseName', label: 'Ejercicio' },
  { value: 'muscleGroupName', label: 'Grupo muscular' },
  { value: 'routineIntensity', label: 'Intensidad (Baja → Alta)' },
];

const DIRECTION_LABELS = {
  asc: '↑',
  desc: '↓',
} as const;

/**
 * Results view for the exercise usage report.
 * Desktop: two-column layout (ranking + distribution panel).
 * Mobile: single column (distribution panel first, then ranking).
 */
export function ExerciseUsageResults({
  computed,
  sort,
  onSortChange,
  chartRef,
  expanded,
  onToggleExpand,
}: ExerciseUsageResultsProps) {
  const { rankedRows, totals } = computed;
  const maxUsageCount = rankedRows.length > 0 ? rankedRows[0].usageCount : 0;

  const displayRows = expanded ? rankedRows : rankedRows.slice(0, 10);
  const hasMore = rankedRows.length > 10;

  return (
    <div className={styles.container}>
      {/* Sort controls */}
      <div className={styles.sortControls} aria-label="Opciones de ordenación">
        <div className={styles.sortSelectWrapper}>
          <SelectField
            id="rep02-sort-field"
            label="Ordenar por"
            options={SORT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            value={sort.accessor}
            onChange={(event) =>
              onSortChange({
                accessor: event.target.value as ExerciseUsageSortAccessor,
                direction: sort.direction,
              })
            }
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={sort.direction === 'desc' ? 'Ordenar ascendente' : 'Ordenar descendente'}
          aria-pressed={true}
          onClick={() =>
            onSortChange({
              accessor: sort.accessor,
              direction: sort.direction === 'asc' ? 'desc' : 'asc',
            })
          }
        >
          {sort.direction === 'desc' ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </Button>
      </div>

      {/* Desktop: two columns */}
      <div className={styles.grid}>
        {/* Left column: Ranking */}
        <section className={styles.rankingSection} aria-labelledby="ranking-heading">
          <header className={styles.rankingHeader}>
            <h2 id="ranking-heading" className={styles.rankingTitle}>
              Ranking de uso
            </h2>
            <span className={styles.resultsCount}>
              {rankedRows.length} resultado{rankedRows.length !== 1 ? 's' : ''}
            </span>
          </header>

          <div
            className={styles.rankingList}
            role="list"
            aria-label="Ranking de ejercicios más utilizados"
          >
            {displayRows.map((row) => (
              <UsageRankingItem
                key={`${row.idExercise}-${row.routineIntensity}-${row.idMuscleGroup}`}
                item={row}
                maxUsageCount={maxUsageCount}
                isTop3={row.rank <= 3}
              />
            ))}
          </div>

          {hasMore && (
            <div className={styles.expandAction}>
              <Button
                type="button"
                variant="secondary"
                onClick={onToggleExpand}
                className={styles.viewAllButton}
              >
                Ver los {rankedRows.length} resultados
              </Button>
            </div>
          )}
        </section>

        {/* Right column: Distribution panel (with ref for PDF capture) */}
        <UsageDistributionPanel computed={computed} chartRef={chartRef} />
      </div>

      {/* Mobile: distribution panel first (rendered again for mobile, no ref) */}
      <div className={styles.mobileDistribution} aria-hidden="true">
        <UsageDistributionPanel computed={computed} />
      </div>
    </div>
  );
}
