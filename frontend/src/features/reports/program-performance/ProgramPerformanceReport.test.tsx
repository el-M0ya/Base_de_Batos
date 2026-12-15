import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type {
  AdjustmentCohortComparison,
  ExerciseAbandonmentReport,
  IntensityPerformanceCorrelation,
} from '../api/types';
import { findReport } from '../components/reportsRegistry';
import { ProgramPerformanceReport } from './ProgramPerformanceReport';

const mocks = vi.hoisted(() => ({
  useIntensityPerformanceCorrelations: vi.fn(),
  useExerciseAbandonmentReport: vi.fn(),
  useAdjustmentCohortComparisons: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../api/useReportsData', () => ({
  useIntensityPerformanceCorrelations: mocks.useIntensityPerformanceCorrelations,
  useExerciseAbandonmentReport: mocks.useExerciseAbandonmentReport,
  useAdjustmentCohortComparisons: mocks.useAdjustmentCohortComparisons,
}));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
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

const t = messages.reports.programPerformance;

/**
 * Finds a section chart by the start of its caption (the legend follows it).
 *
 * @param title - Chart title from `messages.ts`.
 */
function chart(title: string): HTMLElement {
  return screen.getByRole('figure', { name: (name) => name.startsWith(title) });
}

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
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
  mocks.captureChartAsPng.mockReset();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useIntensityPerformanceCorrelations.mockReturnValue({ ...idleQuery, data: correlations });
  mocks.useExerciseAbandonmentReport.mockReturnValue({ ...idleQuery, data: pendingAbandonment });
  mocks.useAdjustmentCohortComparisons.mockReturnValue({ ...idleQuery, data: comparisons });
});

describe('ProgramPerformanceReport', () => {
  it('charts every program and keeps incomplete ones in the table', () => {
    renderReport();

    const figure = chart(t.correlation.chartTitle);
    expect(within(figure).getByText('Fuerza')).toBeInTheDocument();
    expect(within(figure).getByText('+0,75')).toBeInTheDocument();
    expect(within(figure).getByText('Movilidad')).toBeInTheDocument();
    expect(within(figure).getByText(messages.common.emptyValue)).toBeInTheDocument();
    const table = screen.getByRole('table', { name: t.correlation.tableLabel });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText(t.correlation.statuses.INSUFFICIENT_DATA)).toBeInTheDocument();
    expect(screen.queryByText(t.correlation.chartEmptyTitle)).not.toBeInTheDocument();
  });

  it('features the coefficient farthest from zero, not the first one returned', () => {
    mocks.useIntensityPerformanceCorrelations.mockReturnValue({
      ...idleQuery,
      data: [
        ...correlations,
        {
          programId: 3,
          programName: 'Cardio',
          correlation: -0.9,
          observationCount: 1,
          calculationStatus: 'CALCULATED',
        },
      ],
    });
    renderReport();

    const insight = screen.getByRole('complementary', { name: t.correlation.insightLabel });
    expect(within(insight).getByText('Cardio')).toBeInTheDocument();
    expect(within(insight).getByText(t.correlation.insightValue('-0,90'))).toBeInTheDocument();
    expect(within(insight).getByText(t.correlation.observationCount(1))).toBeInTheDocument();
    expect(within(insight).getByText(t.correlation.relationships.negative)).toBeInTheDocument();
  });

  it('keeps adjustment rows if either completion rate is missing', () => {
    renderReport();

    const figure = chart(t.adjustments.chartTitle);
    expect(within(figure).getByText('Fuerza · Centro')).toBeInTheDocument();
    expect(within(figure).getByText('Movilidad · Centro')).toBeInTheDocument();
    expect(within(figure).getAllByText(messages.common.emptyValue)).toHaveLength(1);
    expect(within(figure).getByText(t.adjustments.cohortSizeValue(5))).toBeInTheDocument();
    expect(within(figure).getByText(t.adjustments.cohortSizeValue(2))).toBeInTheDocument();
    const table = screen.getByRole('table', { name: t.adjustments.tableLabel });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText(messages.common.emptyValue)).toBeInTheDocument();
  });

  it('filters the cohort comparison by site and program', async () => {
    const user = userEvent.setup();
    mocks.useAdjustmentCohortComparisons.mockReturnValue({
      ...idleQuery,
      data: [
        ...comparisons,
        {
          siteId: 2,
          siteName: 'Playa',
          programId: 1,
          programName: 'Fuerza',
          adjustmentClientCount: 1,
          adjustmentCohortCompletionRate: 0.5,
          siteAverageCompletionRate: 0.6,
        },
      ],
    });
    renderReport();
    const table = () => screen.getByRole('table', { name: t.adjustments.tableLabel });
    expect(within(table()).getAllByRole('row')).toHaveLength(4);

    await user.selectOptions(
      screen.getByRole('combobox', { name: t.adjustments.siteFilterLabel }),
      'Playa',
    );
    expect(within(table()).getAllByRole('row')).toHaveLength(2);
    expect(within(chart(t.adjustments.chartTitle)).getByText('Fuerza · Playa')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole('combobox', { name: t.adjustments.programFilterLabel }),
      'Movilidad',
    );
    expect(screen.getByText(t.adjustments.filteredEmptyTitle)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: t.adjustments.tableLabel })).not.toBeInTheDocument();
  });

  it('explains the missing cohort chart when no pair has a known rate', () => {
    mocks.useAdjustmentCohortComparisons.mockReturnValue({
      ...idleQuery,
      data: comparisons.map((row) => ({
        ...row,
        adjustmentCohortCompletionRate: null,
        siteAverageCompletionRate: null,
      })),
    });
    renderReport();

    expect(screen.getByText(t.adjustments.chartEmptyTitle)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: t.adjustments.tableLabel })).toBeInTheDocument();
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

  it('includes the correlation chart image in the REP-06a PDF export options', async () => {
    renderReport();
    const buttons = screen.getAllByRole('button', { name: 'Exportar PDF' });
    expect(buttons.length).toBeGreaterThan(0);
    await userEvent.click(buttons[0] as HTMLElement);

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBe('data:image/png;base64,abc');
    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });

  it('offers table-only export when correlation chart capture fails', async () => {
    renderReport();
    mocks.captureChartAsPng.mockRejectedValue(new Error('chart-capture: boom'));
    const buttons = screen.getAllByRole('button', { name: 'Exportar PDF' });
    expect(buttons.length).toBeGreaterThan(0);
    await userEvent.click(buttons[0] as HTMLElement);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo capturar el gráfico para el PDF.',
    );
    expect(screen.getByRole('button', { name: 'Reintentar captura' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Exportar solo la tabla' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Exportar solo la tabla' }));
    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBeUndefined();
  });

  it('includes the adjustments chart image in the REP-06c PDF export options', async () => {
    renderReport();
    const buttons = screen.getAllByRole('button', { name: 'Exportar PDF' });
    expect(buttons.length).toBeGreaterThan(0);
    await userEvent.click(buttons[buttons.length - 1] as HTMLElement);
    const options = mocks.exportToPdf.mock.calls[mocks.exportToPdf.mock.calls.length - 1]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBe('data:image/png;base64,abc');
    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });
});
