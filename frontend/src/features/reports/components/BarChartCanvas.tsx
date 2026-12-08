/**
 * Recharts bar chart used by ChartPanel.
 *
 * @remarks
 * Kept in its own file so ChartPanel can load it lazily. It uses one bar
 * series, matching the REP-05 prototype's purple gradient, value labels and
 * two-line category labels.
 */
import { useId } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartDatum } from './ChartPanel';

/** Props of the bar chart. */
export interface BarChartCanvasProps {
  /** One bar per item. */
  data: ChartDatum[];
  /** Name of the measured value, shown in the tooltip. */
  valueLabel: string;
  comparisonSeriesLabel?: string;
  comparisonSeriesColor?: string;
  yDomain?: [number, number];
  yTicks?: number[];
  referenceLine?: number;
  valueFormatter?: (value: number) => string;
  barLabelFormatter?: (value: number) => string;
}

interface CategoryTickProps {
  x?: number;
  y?: number;
  payload?: { value?: unknown };
}

const GRID = 'var(--color-border)';
const AXIS_TEXT = 'var(--color-text-muted)';

function CategoryTick({ x = 0, y = 0, payload }: CategoryTickProps) {
  const parts = String(payload?.value ?? '').split(' · ');
  const program = parts[0] ?? '';
  const group = parts.slice(1).join(' · ');

  return (
    <g transform={'translate(' + x + ', ' + y + ')'}>
      <text
        dy={14}
        fill={AXIS_TEXT}
        fontFamily="var(--font-body)"
        fontSize={12}
        textAnchor="middle"
      >
        <tspan x={0}>{program}</tspan>
        {group !== '' && <tspan x={0} dy={16}>{group}</tspan>}
      </text>
    </g>
  );
}

/** Draws the bars. Default export so React.lazy can load it. */
export default function BarChartCanvas({
  data,
  valueLabel,
  comparisonSeriesLabel,
  comparisonSeriesColor = 'var(--color-info)',
  yDomain,
  yTicks,
  referenceLine,
  valueFormatter = (value) => String(value),
  barLabelFormatter = valueFormatter,
}: BarChartCanvasProps) {
  const gradientId = 'report-bar-' + useId().replace(/:/g, '');
  const largestValue = Math.max(0, ...data.map((item) => item.value));
  const axisMaximum = Math.max(5, Math.ceil(largestValue / 5) * 5);
  const axisTicks = Array.from({ length: axisMaximum / 5 + 1 }, (_, index) => index * 5);
  const chartDomain: [number, number] = yDomain ?? [0, axisMaximum];
  const chartTicks: number[] = yTicks ?? axisTicks;

  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart data={data} margin={{ top: 20, right: 16, bottom: 4, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="var(--color-primary-deep)" />
            <stop offset="100%" stopColor="var(--color-primary)" />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={GRID} strokeOpacity={0.6} />
        <XAxis
          dataKey="label"
          tick={<CategoryTick />}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          interval={0}
          height={52}
          tickMargin={8}
        />
        <YAxis
          allowDecimals={yDomain !== undefined}
          domain={chartDomain}
          ticks={chartTicks}
          tickFormatter={(value: number) => valueFormatter(value)}
          tick={{ fill: AXIS_TEXT, fontFamily: 'var(--font-body)', fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          width={40}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-surface-raised)' }}
          contentStyle={{
            background: 'var(--color-surface-raised)',
            border: '1px solid var(--color-border-input)',
            borderRadius: 12,
            color: 'var(--color-text)',
          }}
          labelStyle={{ color: 'var(--color-text)' }}
          itemStyle={{ color: 'var(--color-text)' }}
          formatter={(value) => valueFormatter(Number(value))}
        />
        {referenceLine !== undefined && (
          <ReferenceLine y={referenceLine} stroke="var(--color-text-subtle)" strokeDasharray="4 4" />
        )}
        {comparisonSeriesLabel !== undefined && <Legend />}
        <Bar
          dataKey="value"
          name={valueLabel}
          fill={'url(#' + gradientId + ')'}
          radius={[12, 12, 0, 0]}
          maxBarSize={72}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="value"
            position="top"
            fill="var(--color-info)"
            fontFamily="var(--font-body)"
            fontSize={12}
            fontWeight={600}
            formatter={(value) => barLabelFormatter(Number(value))}
          />
        </Bar>
        {comparisonSeriesLabel !== undefined && (
          <Bar
            dataKey="comparisonValue"
            name={comparisonSeriesLabel}
            fill={comparisonSeriesColor}
            radius={[12, 12, 0, 0]}
            maxBarSize={72}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="comparisonValue"
              position="top"
              fill="var(--color-text-muted)"
              fontFamily="var(--font-body)"
              fontSize={12}
              fontWeight={600}
              formatter={(value) => value == null ? '' : barLabelFormatter(Number(value))}
            />
          </Bar>
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}
