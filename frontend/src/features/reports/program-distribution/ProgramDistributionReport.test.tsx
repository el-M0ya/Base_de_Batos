import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type { ProgramDistributionRow } from '../api/types';
import { findReport } from '../components/reportsRegistry';
import { ProgramDistributionReport } from './ProgramDistributionReport';

const mocks = vi.hoisted(() => ({
  useProgramDistributions: vi.fn(),
  chart: vi.fn(),
  captureExport: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../api/useReportsData', () => ({
  useProgramDistributions: mocks.useProgramDistributions,
}));
vi.mock('../components/ChartPanel', () => ({
  ChartPanel: (props: { title: string; data: unknown[] }) => {
    mocks.chart(props);
    return <div data-testid="report-chart" />;
  },
}));
vi.mock('../../../shared/components/actions/ExportPdfButton', () => ({
  ExportPdfButton: ({ getExport }: { getExport: () => unknown }) => (
    <button
      onClick={async () => mocks.captureExport(await getExport())}
    >
      {messages.pdfExport.button}
    </button>
  ),
}));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));

const rows: ProgramDistributionRow[] = [
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'LOW',
    exerciseCount: 8,
    routineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'HIGH',
    exerciseCount: 3,
    routineCount: 1,
    balanceCriteriaMet: true,
    balanceStatus: 'MET',
  },
  {
    programId: 2,
    programName: 'Acondicionamiento',
    muscleGroupId: null,
    muscleGroupName: null,
    intensityLevel: null,
    exerciseCount: 2,
    routineCount: 1,
    balanceCriteriaMet: false,
    balanceStatus: 'NOT_MET',
  },
];

const t = messages.reports.programDistribution;

const idleQuery = {
  data: rows,
  isPending: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
};

function renderReport() {
  const report = findReport('rep-05');
  if (report === undefined) throw new Error('REP-05 is missing from the report registry.');
  return render(
    <MemoryRouter>
      <ProgramDistributionReport report={report} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.captureChartAsPng.mockReset();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useProgramDistributions.mockReturnValue(idleQuery);
});

describe('ProgramDistributionReport', () => {
  it('aggregates chart totals while keeping detail rows and incomplete criteria visible', () => {
    renderReport();

    expect(mocks.chart).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          { label: 'Fuerza general · Piernas', value: 11 },
          { label: 'Acondicionamiento · Sin grupo muscular', value: 2 },
        ],
      }),
    );

    const table = screen.getByRole('table', {
      name: messages.reports.programDistribution.tableLabel,
    });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(
      within(table).getByText(messages.reports.programDistribution.balancePending),
    ).toBeInTheDocument();
    expect(
      within(table).getByText(messages.reports.programDistribution.missingMuscleGroup),
    ).toBeInTheDocument();
    expect(within(table).getByText(messages.common.emptyValue)).toBeInTheDocument();
  });

  it('keeps the PDF export in the table sort order selected by the user', async () => {
    const user = userEvent.setup();
    renderReport();

    const programSort = screen.getByRole('button', {
      name: messages.dataTable.sortBy(messages.reports.programDistribution.columns.program, 'desc'),
    });
    await user.click(programSort);
    await user.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const exported = mocks.captureExport.mock.calls[0]?.[0] as
      | {
          table: { body: string[][] };
        }
      | undefined;
    expect(exported?.table.body[0]?.[0]).toBe('Fuerza general');
    expect(exported?.table.body.at(-1)?.[0]).toBe('Acondicionamiento');
  });

  it('compares only the programs left on, in the chart, the table and the PDF', async () => {
    const user = userEvent.setup();
    renderReport();

    const filter = screen.getByRole('group', { name: t.filterLegend });
    expect(within(filter).getByRole('checkbox', { name: 'Fuerza general' })).toBeChecked();
    await user.click(within(filter).getByRole('checkbox', { name: 'Fuerza general' }));

    expect(mocks.chart).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: [{ label: 'Acondicionamiento · Sin grupo muscular', value: 2 }],
      }),
    );
    const table = screen.getByRole('table', { name: t.tableLabel });
    expect(within(table).getAllByRole('row')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: messages.pdfExport.button }));
    const exported = mocks.captureExport.mock.calls[0]?.[0] as
      { subtitle: string; table: { body: string[][] } } | undefined;
    expect(exported?.table.body).toHaveLength(1);
    expect(exported?.subtitle).toContain(t.pdfProgramsSubtitle('Acondicionamiento'));
  });

  it('asks for a program and hides the export when every chip is off', async () => {
    const user = userEvent.setup();
    renderReport();

    const filter = screen.getByRole('group', { name: t.filterLegend });
    for (const checkbox of within(filter).getAllByRole('checkbox')) await user.click(checkbox);

    expect(screen.getByText(t.noProgramsSelectedTitle)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: messages.pdfExport.button }),
    ).not.toBeInTheDocument();
  });

  it('keeps the table but explains the missing chart when no program has exercises', () => {
    mocks.useProgramDistributions.mockReturnValue({
      ...idleQuery,
      data: rows.map((row) => ({ ...row, exerciseCount: 0 })),
    });
    renderReport();

    expect(screen.getByText(t.chartEmptyTitle)).toBeInTheDocument();
    expect(mocks.chart).not.toHaveBeenCalled();
    expect(screen.getByRole('table', { name: t.tableLabel })).toBeInTheDocument();
  });

  it('shows loading, empty and retryable error states from the query', async () => {
    mocks.useProgramDistributions.mockReturnValue({
      ...idleQuery,
      isPending: true,
      data: undefined,
    });
    const { rerender } = renderReport();
    expect(screen.getByRole('status')).toHaveTextContent(messages.states.loading);

    mocks.useProgramDistributions.mockReturnValue({ ...idleQuery, data: [] });
    const report = findReport('rep-05');
    if (report === undefined) throw new Error('REP-05 is missing from the report registry.');
    rerender(
      <MemoryRouter>
        <ProgramDistributionReport report={report} />
      </MemoryRouter>,
    );
    expect(screen.getByText(messages.reports.detail.emptyTitle)).toBeInTheDocument();

    const refetch = vi.fn();
    mocks.useProgramDistributions.mockReturnValue({ ...idleQuery, isError: true, refetch });
    rerender(
      <MemoryRouter>
        <ProgramDistributionReport report={report} />
      </MemoryRouter>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});
