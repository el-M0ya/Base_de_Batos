import type { CSSProperties } from 'react';
import styles from './SegmentedBar.module.css';

/** One part of the bar. */
export interface BarSegment {
  /** Stable React key. */
  key: string;
  /** Legend text, e.g. "Clientes". */
  label: string;
  /** Amount; the segment's width is its share of the total. */
  value: number;
  /** CSS color of the segment and its legend dot, e.g. `var(--color-success)`. */
  color: string;
}

/** Props of the segmented bar. */
export interface SegmentedBarProps {
  /** Accessible name of the legend, e.g. "Cuentas activas por rol". */
  label: string;
  segments: readonly BarSegment[];
}

/**
 * Rounded bar split into colored parts, with a legend of labels and values.
 *
 * @remarks
 * The bar is decorative: the legend carries every number as text, so the
 * figures are readable without telling colors apart. Segments with a value
 * of 0 stay in the legend but take no width.
 *
 * @param props - Bar properties.
 */
export function SegmentedBar({ label, segments }: SegmentedBarProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div className={styles.wrapper}>
      <div className={styles.bar} aria-hidden="true">
        {total > 0 &&
          segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <span
                key={segment.key}
                className={styles.segment}
                style={{ flexGrow: segment.value, background: segment.color }}
              />
            ))}
      </div>
      <ul className={styles.legend} aria-label={label}>
        {segments.map((segment) => (
          <li
            key={segment.key}
            className={styles.item}
            style={{ '--segment-color': segment.color } as CSSProperties}
          >
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.itemLabel}>{segment.label}</span>{' '}
            <strong className={styles.value}>{segment.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
