import { forwardRef, type RefObject } from 'react';
import { SegmentedBar, type BarSegment } from '../../../shared/components/dashboard/SegmentedBar';
import { Badge } from '../../../shared/components/badges/Badge';
import type { ExerciseUsageComputed, IntensityLevel } from './exerciseUsageData';
import styles from './UsageDistributionPanel.module.css';

interface UsageDistributionPanelProps {
  /** Computed data from exerciseUsageData. */
  computed: ExerciseUsageComputed;
  /** Ref for PDF chart capture. */
  chartRef?: RefObject<HTMLDivElement | null>;
}

const INTENSITY_LABELS: Record<IntensityLevel, string> = {
  HIGH: 'Alta',
  MEDIUM: 'Media',
  LOW: 'Baja',
};

const INTENSITY_COLORS: Record<IntensityLevel, string> = {
  HIGH: 'var(--color-intensity-high)',
  MEDIUM: 'var(--color-intensity-medium)',
  LOW: 'var(--color-intensity-low)',
};

/**
 * Distribution panel showing intensity breakdown (SegmentedBar + 3 tiles)
 * and muscle group distribution bars.
 * This is the chart for RF-43.
 */
export const UsageDistributionPanel = forwardRef<HTMLDivElement, UsageDistributionPanelProps>(
  ({ computed, chartRef }, ref) => {
    const mergedRef = (el: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(el);
      else if (ref && 'current' in ref) ref.current = el;
      // Only forward to chartRef if it's provided (not undefined)
      if (chartRef !== undefined) {
        if (typeof chartRef === 'function') chartRef(el);
        else if (chartRef && 'current' in chartRef) chartRef.current = el;
      }
    };

    const { totals, percentages } = computed;

    // Intensity segments for SegmentedBar (order: Alta, Media, Baja)
    const intensitySegments: BarSegment[] = [
      {
        key: 'HIGH',
        label: 'Alta',
        value: percentages.byIntensity.HIGH,
        color: INTENSITY_COLORS.HIGH,
      },
      {
        key: 'MEDIUM',
        label: 'Media',
        value: percentages.byIntensity.MEDIUM,
        color: INTENSITY_COLORS.MEDIUM,
      },
      {
        key: 'LOW',
        label: 'Baja',
        value: percentages.byIntensity.LOW,
        color: INTENSITY_COLORS.LOW,
      },
    ];

    // Muscle group distribution (already sorted, with "Otros" if needed)
    const mgDistribution = totals.byMuscleGroup
      ? Object.entries(totals.byMuscleGroup)
          .map(([id, { name, count }]) => ({
            id: Number(id),
            name,
            count,
            percentage: percentages.byMuscleGroup[Number(id)] ?? 0,
            isOthers: false,
          }))
          .sort((a, b) => b.count - a.count)
      : [];

    return (
      <div
        ref={mergedRef}
        className={styles.panel}
        role="region"
        aria-label="Distribución de ejercicios"
      >
        {/* Intensity section */}
        <section className={styles.section} aria-labelledby="intensity-heading">
          <h2 id="intensity-heading" className={styles.sectionTitle}>
            Distribución por intensidad
          </h2>

          <SegmentedBar
            label="Usos de ejercicios por intensidad objetivo"
            segments={intensitySegments}
          />

          {/* Three intensity tiles */}
          <div className={styles.tiles} aria-hidden="true">
            {(['HIGH', 'MEDIUM', 'LOW'] as IntensityLevel[]).map((level) => (
              <div key={level} className={styles.tile}>
                <span
                  className={styles.tileDot}
                  style={{ background: INTENSITY_COLORS[level] } as React.CSSProperties}
                  aria-hidden="true"
                />
                <span className={styles.tileLabel}>{INTENSITY_LABELS[level]}</span>
                <span className={styles.tilePercent}>{percentages.byIntensity[level]}%</span>
                <span className={styles.tileCount}>{totals.byIntensity[level]} usos</span>
              </div>
            ))}
          </div>
        </section>

        {/* Muscle group section */}
        <section className={styles.section} aria-labelledby="muscle-group-heading">
          <h2 id="muscle-group-heading" className={styles.sectionTitle}>
            Por grupo muscular
          </h2>

          <div className={styles.muscleGroupBars}>
            {mgDistribution.map((group) => (
              <div key={group.id} className={styles.mgBar}>
                <span className={styles.mgName}>{group.name}</span>
                <div className={styles.mgBarWrapper} aria-hidden="true">
                  <div
                    className={styles.mgBarVisual}
                    style={{ width: `${group.percentage}%` } as React.CSSProperties}
                  />
                </div>
                <span className={styles.mgValue}>
                  {group.percentage}% · {group.count} usos
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  },
);

UsageDistributionPanel.displayName = 'UsageDistributionPanel';
