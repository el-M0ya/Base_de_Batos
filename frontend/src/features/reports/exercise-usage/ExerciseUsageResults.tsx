import { type RefObject } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { messages } from '../../../shared/i18n/messages';
import { UsageRankingItem } from './UsageRankingItem';
import { UsageDistributionPanel } from './UsageDistributionPanel';
import type {
  ExerciseUsageComputed,
  ExerciseUsageSort,
  ExerciseUsageSortAccessor,
} from './exerciseUsageData';
import styles from './ExerciseUsageResults.module.css';

const t = messages.reports.rep02;
const detail = messages.reports.detail;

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

const SORT_ACCESSORS: readonly ExerciseUsageSortAccessor[] = [
  'usageCount',
  'exerciseName',
  'muscleGroupName',
  'routineIntensity',
];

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
  const { rankedRows } = computed;
  const maxUsageCount = rankedRows.at(0)?.usageCount ?? 0;

  const displayRows = expanded ? rankedRows : rankedRows.slice(0, 10);
  const hasMore = rankedRows.length > 10;

  return (
    <div className={styles.container}>
      {/* Sort controls */}
      <div className={styles.sortControls} aria-label={t.sortControlsLabel}>
        <div className={styles.sortSelectWrapper}>
          <SelectField
            label={detail.sortBy}
            options={SORT_ACCESSORS.map((value) => ({ value, label: t.sortOptions[value] }))}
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
          aria-label={sort.direction === 'desc' ? detail.sortAscending : detail.sortDescending}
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
              {t.rankingTitle}
            </h2>
            <span className={styles.resultsCount}>{detail.resultsCount(rankedRows.length)}</span>
          </header>

          <div className={styles.rankingList} role="list" aria-label={t.rankingListLabel}>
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
                {t.showAll(rankedRows.length)}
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
