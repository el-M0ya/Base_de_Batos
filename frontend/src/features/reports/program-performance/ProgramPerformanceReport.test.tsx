import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { formatPercent } from '../../../shared/i18n/formatPercent';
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
  captureExport: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../api/useReportsData', () => ({
  useIntensityPerformanceCorrelations: mocks.useIntensityPerformanceCorrelations,
  useExerciseAbandonmentReport: mocks.useExerciseAbandonmentReport,
  useAdjustmentCohortComparisons: mocks.useAdjustmentCohortComparisons,
}));
vi.mock('../../../shared/components/actions/ExportPdfButton', () => ({
  ExportPdfButton: ({ getExport }: { getExport: () => unknown }) => (
    <button onClick={async () => mocks.captureExport(await getExport())}>
      {messages.pdfExport.button}
    </button>
  ),
}));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));

const correlations: IntensityPerformanceCorrelation[] = [
  {
    programId: 1,
    programName: 'Fuerza',
    correlation: -0.62,
    observationCount: 14,
    calculationStatus: 'CALCULATED',
  },
  {
    programId: 3,
    programName: 'Cardio',
    correlation: 0.21,
    observationCount: 6,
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
    adjustmentClientCount: 3,
    adjustmentCohortCompletionRate: 0.62,
    siteAverageCompletionRate: 0.78,
  },
  {
    siteId: 2,
    siteName: 'Playa',
    programId: 2,
    programName: 'Movilidad',
    adjustmentClientCount: 2,
    adjustmentCohortCompletionRate: 0.9,
    siteAverageCompletionRate: 0.7,
  },
];
const abandonment: ExerciseAbandonmentReport = {
  available: false,
  status: 'DEFINITION_PENDING',
  reason: 'pending',
  rows: [],
};

const t = messages.reports.programPerformance;
const ready = { isPending: false, isError: false, isFetching: false, refetch: vi.fn() };

/** Shows the current query string so tests can check the tab in the URL. */
function LocationProbe() {
  return <output data-testid="location">{useLocation().search}</output>;
}

function renderReport(entry = '/reports/rep-06') {
  const report = findReport('rep-06');
  if (report === undefined) throw new Error('REP-06 is missing from the report registry.');
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[entry]}>
        <ProgramPerformanceReport report={report} />
        <LocationProbe />
      </MemoryRouter>,
    ),
  };
}

function headings(listName: string) {
  return within(screen.getByRole('list', { name: listName }))
    .getAllByRole('article')
    .map((card) => within(card).getByRole('heading', { level: 3 }).textContent);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useIntensityPerformanceCorrelations.mockReturnValue({ ...ready, data: correlations });
  mocks.useExerciseAbandonmentReport.mockReturnValue({ ...ready, data: abandonment });
  mocks.useAdjustmentCohortComparisons.mockReturnValue({ ...ready, data: comparisons });
});

describe('ProgramPerformanceReport', () => {
  it('opens the correlation tab and renders only that section', () => {
    renderReport();

    expect(screen.getByRole('button', { name: t.tabs.correlation })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(mocks.useAdjustmentCohortComparisons).not.toHaveBeenCalled();
    expect(mocks.useExerciseAbandonmentReport).not.toHaveBeenCalled();
  });

  it('shows the tiles and one card per calculated program, strongest first', () => {
    renderReport();

    const tiles = screen.getByText(t.correlation.tiles.strongest).closest('dl') as HTMLElement;
    expect(within(tiles).getByText('-0,62')).toBeInTheDocument();
    expect(within(tiles).getByText('2 de 3')).toBeInTheDocument();
    expect(headings(t.correlation.cardsLabel)).toEqual(['Fuerza', 'Cardio']);
    const card = screen.getByRole('article', { name: 'Fuerza' });
    expect(card).toHaveTextContent('Moderada negativa · 14 observaciones');
  });

  it('hides programs without a coefficient behind a toggle', async () => {
    const { user } = renderReport();

    expect(screen.queryByText('Movilidad')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.correlation.showWithoutData(1) }));

    const others = screen.getByRole('list', { name: t.correlation.withoutDataLabel });
    expect(others).toHaveTextContent('Movilidad');
    expect(others).toHaveTextContent('Datos insuficientes');
  });

  it('keeps the tab in the URL and opens a linked section', async () => {
    const { user } = renderReport();

    await user.click(screen.getByRole('button', { name: t.tabs.adjustments }));
    expect(screen.getByTestId('location')).toHaveTextContent('?section=adjustments');
    expect(screen.getByRole('combobox', { name: t.adjustments.siteFilterLabel })).toBeVisible();
  });

  it('explains why the abandonment ranking is pending', () => {
    renderReport('/reports/rep-06?section=abandonment');

    expect(screen.getByRole('heading', { name: t.abandonment.pendingTitle })).toBeVisible();
    expect(screen.getByText(t.abandonment.pendingDescription)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: messages.pdfExport.button }),
    ).not.toBeInTheDocument();
  });

  it('compares each site and program and colors the difference by sign', async () => {
    const { user } = renderReport('/reports/rep-06?section=adjustments');

    // Sorted by difference, lowest first.
    expect(headings(t.adjustments.cardsLabel)).toEqual(['Centro · Fuerza', 'Playa · Movilidad']);
    expect(screen.getByText(t.adjustments.difference(-16))).toHaveClass('negative');
    expect(screen.getByText(t.adjustments.difference(20))).toHaveClass('positive');

    await user.selectOptions(
      screen.getByRole('combobox', { name: t.adjustments.siteFilterLabel }),
      'Playa',
    );
    expect(headings(t.adjustments.cardsLabel)).toEqual(['Playa · Movilidad']);
  });

  it('keeps the adjustment filters in place while loading', () => {
    mocks.useAdjustmentCohortComparisons.mockReturnValue({
      ...ready,
      data: undefined,
      isPending: true,
    });
    renderReport('/reports/rep-06?section=adjustments');

    expect(screen.getByRole('combobox', { name: t.adjustments.siteFilterLabel })).toBeDisabled();
  });

  it('exports the active section with its own table', async () => {
    const { user } = renderReport('/reports/rep-06?section=adjustments');

    await user.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const options = mocks.captureExport.mock.calls[0]?.[0];
    expect(options.fileName).toBe(t.adjustments.pdfFileName);
    expect(options.table.head).toEqual(Object.values(t.adjustments.pdfColumns));
    expect(options.table.body[0]).toEqual([
      'Centro',
      'Fuerza',
      '3',
      formatPercent(0.62),
      formatPercent(0.78),
      t.adjustments.difference(-16),
    ]);
  });
});
