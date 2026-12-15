/**
 * Recharts bar chart used by `ChartPanel`.
 *
 * @remarks
 * Kept in its own file so `ChartPanel` can load it lazily: Recharts is only
 * downloaded when a report actually shows a chart. Single series, so there is
 * no legend (the panel title names it); purple gradient bars with their value
 * on top and two-line category labels ("Programa · Grupo"), as in the REP-05
 * prototype.
 */
import { useId } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartDatum } from './ChartPanel';

/** Props of the bar chart. */
export interface BarChartCanvasProps {
  /** Bars to draw, in order. */
  data: ChartDatum[];
  /** Name of the measured value, shown in the tooltip. */
  valueLabel: string;
}

/** Props Recharts passes to a custom axis tick. */
interface CategoryTickProps {
  x?: number;
  y?: number;
  payload?: { value?: unknown };
}

// FORJA tokens (CSS variables work in SVG attributes, so dark theme colors apply).
const GRID = 'var(--color-border)';
const AXIS_TEXT = 'var(--color-text-muted)';
/** The vertical axis counts in steps of this size. */
const TICK_STEP = 5;

/** Category label split in two lines at the first " · " (program, then group). */
function CategoryTick({ x = 0, y = 0, payload }: CategoryTickProps) {
  const [first = '', ...rest] = String(payload?.value ?? '').split(' · ');
  const second = rest.join(' · ');

  return (
    <g transform={`translate(${x}, ${y})`}>
      <text
        dy={14}
        fill={AXIS_TEXT}
        fontFamily="var(--font-body)"
        fontSize={12}
        textAnchor="middle"
      >
        <tspan x={0}>{first}</tspan>
        {second !== '' && (
          <tspan x={0} dy={16}>
            {second}
          </tspan>
        )}
      </text>
    </g>
  );
}

/** Draws the bars. Default export so `React.lazy` can load it. */
export default function BarChartCanvas({ data, valueLabel }: BarChartCanvasProps) {
  const gradientId = `report-bar-${useId().replace(/:/g, '')}`;
  const largestValue = Math.max(0, ...data.map((item) => item.value));
  const axisMaximum = Math.max(TICK_STEP, Math.ceil(largestValue / TICK_STEP) * TICK_STEP);
  const ticks = Array.from(
    { length: axisMaximum / TICK_STEP + 1 },
    (_, index) => index * TICK_STEP,
  );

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
          allowDecimals={false}
          domain={[0, axisMaximum]}
          ticks={ticks}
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
        />
        <Bar
          dataKey="value"
          name={valueLabel}
          fill={`url(#${gradientId})`}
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
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
