import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type {
  AdjustmentCohortComparison,
  ExerciseAbandonmentReport,
  IntensityPerformanceCorrelation,
} from '../reportsApi';
import { findReport } from '../reportsRegistry';
import { ProgramPerformanceReport } from './ProgramPerformanceReport';

const mocks = vi.hoisted(() => ({
  useIntensityPerformanceCorrelations: vi.fn(),
  useExerciseAbandonmentReport: vi.fn(),
  useAdjustmentCohortComparisons: vi.fn(),
  chart: vi.fn(),
}));

vi.mock('../useReportsData', () => ({
  useIntensityPerformanceCorrelations: mocks.useIntensityPerformanceCorrelations,
  useExerciseAbandonmentReport: mocks.useExerciseAbandonmentReport,
  useAdjustmentCohortComparisons: mocks.useAdjustmentCohortComparisons,
}));
vi.mock('./ChartPanel', () => ({
  ChartPanel: (props: { title: string; data: unknown[] }) => {
    mocks.chart(props);
    return <figure data-testid="report-chart">{props.title}</figure>;
  },
}));

const correlations: IntensityPerformanceCorrelation[] = [
  {
    programId: 1,
    programName: 'Fuerza',
    correlation: 0.75,
    observationCount: 8,
    calculationStatus: 'CALCULATED',
  },
  {
    programId: 2,
    programName: 'Movilidad',
    correlation: null,
    observationCount: 1,
    calculationStatus: 'INSUFFICIENT_DATA',
  },
];
const comparisons: AdjustmentCohortComparison[] = [
  {
    siteId: 1,
    siteName: 'Centro',
    programId: 1,
    programName: 'Fuerza',
    adjustmentClientCount: 5,
    adjustmentCohortCompletionRate: 0.8,
    siteAverageCompletionRate: 0.65,
  },
  {
    siteId: 1,
    siteName: 'Centro',
    programId: 2,
    programName: 'Movilidad',
    adjustmentClientCount: 2,
    adjustmentCohortCompletionRate: null,
    siteAverageCompletionRate: 0.7,
  },
];

const idleQuery = { isPending: false, isError: false, isFetching: false, refetch: vi.fn() };
const pendingAbandonment: ExerciseAbandonmentReport = {
  available: false,
  status: 'DEFINITION_PENDING',
  reason: 'not exposed in the interface',
  rows: [],
};

function renderReport() {
  const report = findReport('rep-06');
  if (report === undefined) throw new Error('REP-06 is missing from the report registry.');
  return render(
    <MemoryRouter>
      <ProgramPerformanceReport report={report} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useIntensityPerformanceCorrelations.mockReturnValue({ ...idleQuery, data: correlations });
  mocks.useExerciseAbandonmentReport.mockReturnValue({ ...idleQuery, data: pendingAbandonment });
  mocks.useAdjustmentCohortComparisons.mockReturnValue({ ...idleQuery, data: comparisons });
});

describe('ProgramPerformanceReport', () => {
  it('plots only calculated correlations but preserves incomplete programs in the table', () => {
    renderReport();

    expect(mocks.chart).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [{ label: 'Fuerza', value: 0.75 }],
        yDomain: [-1, 1],
        yTicks: [-1, -0.5, 0, 0.5, 1],
        referenceLine: 0,
      }),
    );
    const table = screen.getByRole('table', {
      name: messages.reports.programPerformance.correlation.tableLabel,
    });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(
      within(table).getByText(
        messages.reports.programPerformance.correlation.statuses.INSUFFICIENT_DATA,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(messages.reports.programPerformance.correlation.chartEmptyTitle),
    ).not.toBeInTheDocument();
  });

  it('keeps adjustment rows if either completion rate is missing and plots comparable pairs only', () => {
    renderReport();

    expect(mocks.chart).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [{ label: 'Fuerza · Centro', value: 0.8, comparisonValue: 0.65 }],
        yDomain: [0, 1],
        yTicks: [0, 0.25, 0.5, 0.75, 1],
      }),
    );
    const table = screen.getByRole('table', {
      name: messages.reports.programPerformance.adjustments.tableLabel,
    });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText(messages.common.emptyValue)).toBeInTheDocument();
  });

  it('shows localized abandonment availability states without interpreting backend reason text', () => {
    const { rerender } = renderReport();
    expect(
      screen.getByText(messages.reports.programPerformance.abandonment.pendingStatus),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.reports.programPerformance.abandonment.pendingDescription),
    ).toBeInTheDocument();
    expect(screen.queryByText('not exposed in the interface')).not.toBeInTheDocument();

    const report = findReport('rep-06');
    if (report === undefined) throw new Error('REP-06 is missing from the report registry.');
    mocks.useExerciseAbandonmentReport.mockReturnValue({
      ...idleQuery,
      data: { ...pendingAbandonment, status: 'UNSUPPORTED' },
    });
    rerender(
      <MemoryRouter>
        <ProgramPerformanceReport report={report} />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(messages.reports.programPerformance.abandonment.unsupportedStatus),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.reports.programPerformance.abandonment.unsupportedDescription),
    ).toBeInTheDocument();
  });

  it('handles each query error independently and lets its section retry', async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    mocks.useIntensityPerformanceCorrelations.mockReturnValue({
      ...idleQuery,
      isError: true,
      refetch: retry,
    });
    renderReport();

    expect(
      screen.getByRole('table', {
        name: messages.reports.programPerformance.adjustments.tableLabel,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('shows the correlation chart empty state when no row has a coefficient', () => {
    mocks.useIntensityPerformanceCorrelations.mockReturnValue({
      ...idleQuery,
      data: correlations.map((row) => ({ ...row, correlation: null })),
    });
    renderReport();

    expect(
      screen.getByText(messages.reports.programPerformance.correlation.chartEmptyTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', {
        name: messages.reports.programPerformance.correlation.tableLabel,
      }),
    ).toBeInTheDocument();
  });
});
