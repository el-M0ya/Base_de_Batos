import { lazy, Suspense, useId } from 'react';
import { messages } from '../../../shared/i18n/messages';
import styles from './ChartPanel.module.css';

/** The Recharts chart, loaded only when a panel is rendered. */
const BarChartCanvas = lazy(() => import('./BarChartCanvas'));

/** One bar of the chart. */
export interface ChartDatum {
  /** Category shown on the horizontal axis, e.g. a muscle group. */
  label: string;
  /** Measured value. */
  value: number;
  /** Optional comparison value drawn as a second grouped bar. */
  comparisonValue?: number;
}

/** Props of the chart panel. */
export interface ChartPanelProps {
  /** Chart title; it also names the single series. */
  title: string;
  /** Data to draw. */
  data: ChartDatum[];
  /** Name of the measured value, shown in the tooltip (e.g. "Veces utilizado"). */
  valueLabel: string;
  /** Optional second series label for comparison charts. */
  comparisonSeriesLabel?: string;
  /** Optional color for the comparison series. */
  comparisonSeriesColor?: string;
  /** Fixed vertical axis domain, e.g. [-1, 1] for correlation. */
  yDomain?: [number, number];
  /** Explicit vertical axis ticks. */
  yTicks?: number[];
  /** Optional horizontal reference line, e.g. zero correlation. */
  referenceLine?: number;
  /** Formats axis, tooltip, and bar labels. */
  valueFormatter?: (value: number) => string;
  /** Optional bar-label precision when it differs from the axis and tooltip. */
  barLabelFormatter?: (value: number) => string;
}

/**
 * Thin wrapper over the charting library (Recharts) for the reports.
 *
 * @remarks
 * Reports pass plain `{ label, value }` data and never import Recharts
 * directly, so the library could be replaced in one place. The same data is
 * always shown in the report table, which is the accessible alternative.
 */
export function ChartPanel({
  title,
  data,
  valueLabel,
  comparisonSeriesLabel,
  comparisonSeriesColor,
  yDomain,
  yTicks,
  referenceLine,
  valueFormatter,
  barLabelFormatter,
}: ChartPanelProps) {
  const titleId = useId();
  const chartOptions = {
    ...(comparisonSeriesLabel === undefined ? {} : { comparisonSeriesLabel }),
    ...(comparisonSeriesColor === undefined ? {} : { comparisonSeriesColor }),
    ...(yDomain === undefined ? {} : { yDomain }),
    ...(yTicks === undefined ? {} : { yTicks }),
    ...(referenceLine === undefined ? {} : { referenceLine }),
    ...(valueFormatter === undefined ? {} : { valueFormatter }),
    ...(barLabelFormatter === undefined ? {} : { barLabelFormatter }),
  };
  return (
    <figure className={styles.panel} aria-labelledby={titleId}>
      <figcaption id={titleId} className={styles.title}>
        {title}
      </figcaption>
      <Suspense fallback={<p className={styles.loading}>{messages.reports.detail.chartLoading}</p>}>
        <BarChartCanvas data={data} valueLabel={valueLabel} {...chartOptions} />
      </Suspense>
    </figure>
  );
}
