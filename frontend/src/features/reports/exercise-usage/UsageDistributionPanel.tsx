import { forwardRef } from 'react';
import { SegmentedBar, type BarSegment } from '../../../shared/components/dashboard/SegmentedBar';
import { messages } from '../../../shared/i18n/messages';
import type { ExerciseUsageComputed, IntensityLevel } from './exerciseUsageData';
import styles from './UsageDistributionPanel.module.css';

interface UsageDistributionPanelProps {
  /** Computed data from exerciseUsageData. */
  computed: ExerciseUsageComputed;
  /** Ref for PDF chart capture. */
  chartRef?: React.RefObject<HTMLDivElement | null>;
}

const t = messages.reports.rep02;

const INTENSITY_LABELS: Record<IntensityLevel, string> = t.intensityLevels;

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
      if (chartRef !== undefined && chartRef !== null) {
        chartRef.current = el;
      }
    };

    const { totals, percentages } = computed;

    // Intensity segments for SegmentedBar (order: Alta, Media, Baja)
    const intensitySegments: BarSegment[] = [
      {
        key: 'HIGH',
        label: INTENSITY_LABELS.HIGH,
        value: percentages.byIntensity.HIGH,
        color: INTENSITY_COLORS.HIGH,
      },
      {
        key: 'MEDIUM',
        label: INTENSITY_LABELS.MEDIUM,
        value: percentages.byIntensity.MEDIUM,
        color: INTENSITY_COLORS.MEDIUM,
      },
      {
        key: 'LOW',
        label: INTENSITY_LABELS.LOW,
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
      <div ref={mergedRef} className={styles.panel} role="region" aria-label={t.distributionLabel}>
        {/* Intensity section */}
        <section className={styles.section} aria-labelledby="intensity-heading">
          <h2 id="intensity-heading" className={styles.sectionTitle}>
            {t.intensityTitle}
          </h2>

          <SegmentedBar label={t.intensityBarLabel} segments={intensitySegments} />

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
                <span className={styles.tileCount}>{t.usageCount(totals.byIntensity[level])}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Muscle group section */}
        <section className={styles.section} aria-labelledby="muscle-group-heading">
          <h2 id="muscle-group-heading" className={styles.sectionTitle}>
            {t.muscleGroupTitle}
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
                  {group.percentage}% · {t.usageCount(group.count)}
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
