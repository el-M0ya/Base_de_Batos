import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type { RoutinePerformanceRow, RoutineOption, ProgramDistributionRow } from '../api/types';
import { findReport, type ReportDefinition } from '../components/reportsRegistry';
import { RoutinePerformanceReport } from './RoutinePerformanceReport';
import { RoutinePerformanceResults } from './RoutinePerformanceResults';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useActiveRoutine: vi.fn(),
  useAuthorizedRoutinePrograms: vi.fn(),
  useProgramDistributions: vi.fn(),
  useRoutineOptionsForPrograms: vi.fn(),
  useRoutinePerformance: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../../../shared/hooks/useActiveRoutine', () => ({
  useActiveRoutine: mocks.useActiveRoutine,
}));
vi.mock('../../../shared/hooks/useAuthorizedRoutinePrograms', () => ({
  useAuthorizedRoutinePrograms: mocks.useAuthorizedRoutinePrograms,
}));
vi.mock('../api/useReportsData', () => ({
  useProgramDistributions: mocks.useProgramDistributions,
  useRoutineOptionsForPrograms: mocks.useRoutineOptionsForPrograms,
  useRoutinePerformance: mocks.useRoutinePerformance,
}));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));

function getReportDefinition(id: string): ReportDefinition {
  const definition = findReport(id);
  if (definition === undefined) throw new Error(`Report ${id} is missing from the registry.`);
  return definition;
}

const report: ReportDefinition = getReportDefinition('rep-04');

const routine1001: RoutineOption = {
  routineId: 1001,
  routineName: 'Rutina demo 1001',
  creationDate: '2026-11-25',
  intensityLevel: 'MEDIUM',
  exerciseCount: 2,
};
const routine1004: RoutineOption = {
  routineId: 1004,
  routineName: 'Rutina demo 1004',
  creationDate: '2026-11-20',
  intensityLevel: 'HIGH',
  exerciseCount: 1,
};
const programs: ProgramDistributionRow[] = [
  {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'MEDIUM',
    exerciseCount: 8,
    routineCount: 2,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
  {
    programId: 2,
    programName: 'Acondicionamiento',
    muscleGroupId: 2,
    muscleGroupName: 'Pecho',
    intensityLevel: 'LOW',
    exerciseCount: 4,
    routineCount: 1,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
  },
];
const performanceRows: RoutinePerformanceRow[] = [
  {
    routineId: 1001,
    intensityLevel: 'MEDIUM',
    clientId: 4,
    clientName: 'Elena Valdés',
    exerciseIds: [1, 2],
    exerciseNames: ['Sentadilla', 'Peso muerto rumano'],
    sessionCount: 8,
    completedSessionCount: 7,
    completionRate: 0.875,
  },
];
const performanceRow = performanceRows[0];
if (performanceRow === undefined) throw new Error('REP-04 performance fixture is missing.');

const idleQuery = {
  data: undefined,
  isPending: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
};

function renderInRouter(element: React.ReactNode) {
  return render(<MemoryRouter>{element}</MemoryRouter>);
}

function renderResults() {
  return renderInRouter(
    <RoutinePerformanceResults
      report={report}
      routineId={1001}
      programName="Fuerza general"
      intensityLevel="MEDIUM"
      exerciseNames={['Sentadilla', 'Peso muerto rumano']}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
  mocks.captureChartAsPng.mockReset();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useAuth.mockReturnValue({ user: { id: 'trainer-demo', role: 'trainer' } });
  mocks.useActiveRoutine.mockReturnValue(idleQuery);
  mocks.useAuthorizedRoutinePrograms.mockReturnValue({
    ...idleQuery,
    data: [{ id: 1, name: 'Fuerza general' }],
  });
  mocks.useProgramDistributions.mockReturnValue({ ...idleQuery, data: programs });
  mocks.useRoutineOptionsForPrograms.mockImplementation((items: { id: number }[]) =>
    items.map((program) => ({
      ...idleQuery,
      data: program.id === 1 ? [routine1001] : [routine1004],
    })),
  );
  mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, data: performanceRows });
});

describe('RoutinePerformanceReport', () => {
  it('limits the trainer selector to authorized programs and loads the chosen routine', async () => {
    const user = userEvent.setup();
    renderInRouter(<RoutinePerformanceReport report={report} />);

    const select = screen.getByRole('combobox', {
      name: messages.reports.routinePerformance.routineSelectorLabel,
    });
    expect(within(select).getByRole('option', { name: /Rutina demo 1001/ })).toBeInTheDocument();
    expect(
      within(select).queryByRole('option', { name: /Rutina demo 1004/ }),
    ).not.toBeInTheDocument();

    await user.selectOptions(select, '1001');
    expect(
      await screen.findByRole('table', { name: messages.reports.routinePerformance.tableLabel }),
    ).toHaveTextContent('Elena Valdés');
    expect(screen.getByRole('progressbar', { name: /Elena Valdés/ })).toBeInTheDocument();
  });

  it('offers routines from all represented programs to the administrator', () => {
    mocks.useAuth.mockReturnValue({ user: { id: 'admin-demo', role: 'administrator' } });
    renderInRouter(<RoutinePerformanceReport report={report} />);

    const select = screen.getByRole('combobox', {
      name: messages.reports.routinePerformance.routineSelectorLabel,
    });
    expect(within(select).getByRole('option', { name: /Rutina demo 1001/ })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: /Rutina demo 1004/ })).toBeInTheDocument();
    expect(mocks.useProgramDistributions).toHaveBeenCalled();
  });

  it('shows the client active-routine context and their own performance row', async () => {
    mocks.useAuth.mockReturnValue({ user: { id: 'client-demo', role: 'client' } });
    mocks.useActiveRoutine.mockReturnValue({
      ...idleQuery,
      data: {
        routineId: '41',
        programName: 'Fuerza y potencia',
        intensity: 'MEDIUM',
        exercises: [{ name: 'Sentadilla con barra' }],
      },
    });
    mocks.useRoutinePerformance.mockReturnValue({
      ...idleQuery,
      data: [{ ...performanceRow, routineId: 41, clientName: 'Cliente demo' }],
    });

    renderInRouter(<RoutinePerformanceReport report={report} />);

    expect(
      screen.getByText(messages.reports.routinePerformance.clientContextTitle),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('table', { name: messages.reports.routinePerformance.tableLabel }),
    ).toHaveTextContent('Cliente demo');
  });

  it('shows the empty state when no client has performance rows', () => {
    mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, data: [] });
    renderResults();

    expect(
      screen.getByText(messages.reports.routinePerformance.noPerformanceTitle),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('keeps the table when rows have no completion rates', () => {
    mocks.useRoutinePerformance.mockReturnValue({
      ...idleQuery,
      data: [{ ...performanceRow, completionRate: null }],
    });
    renderResults();

    expect(
      screen.getByText(messages.reports.routinePerformance.chartEmptyTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: messages.reports.routinePerformance.tableLabel }),
    ).toHaveTextContent('Elena Valdés');
  });

  it('shows query loading and error states with a retry action', async () => {
    const user = userEvent.setup();
    mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, isPending: true });
    const { rerender } = renderResults();
    expect(
      screen.getByText(messages.reports.routinePerformance.loadingPerformance),
    ).toBeInTheDocument();

    const retry = vi.fn();
    mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, isError: true, refetch: retry });
    rerender(
      <MemoryRouter>
        <RoutinePerformanceResults
          report={report}
          routineId={1001}
          programName="Fuerza general"
          intensityLevel="MEDIUM"
        />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('colors the chart bar, chart percentage and table badge from the same threshold', () => {
    mocks.useRoutinePerformance.mockReturnValue({
      ...idleQuery,
      data: [
        { ...performanceRow, completionRate: 0.81 },
        { ...performanceRow, clientId: 5, clientName: 'Carlos Mendieta', completionRate: 0.8 },
      ],
    });
    renderResults();

    const chartBarAboveThreshold = screen.getByRole('progressbar', {
      name: /Elena Valdés/,
    }).firstElementChild;
    const chartBarAtThreshold = screen.getByRole('progressbar', {
      name: /Carlos Mendieta/,
    }).firstElementChild;
    expect(chartBarAboveThreshold).toHaveClass('successBar');
    expect(chartBarAtThreshold).toHaveClass('infoBar');

    const table = screen.getByRole('table', {
      name: messages.reports.routinePerformance.tableLabel,
    });
    const rowAboveThreshold = within(table).getByText('Elena Valdés').closest('tr');
    const rowAtThreshold = within(table).getByText('Carlos Mendieta').closest('tr');
    expect(rowAboveThreshold?.querySelector('td:last-child span')).toHaveClass('success');
    expect(rowAtThreshold?.querySelector('td:last-child span')).toHaveClass('info');
  });

  it('includes the captured chart image in the PDF export options', async () => {
    mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, data: performanceRows });
    renderResults();
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options).toBeDefined();
    expect(options.chartImage).toBe('data:image/png;base64,abc');
    expect(mocks.captureChartAsPng).toHaveBeenCalledTimes(1);
  });

  it('offers table-only export when chart capture fails', async () => {
    mocks.useRoutinePerformance.mockReturnValue({ ...idleQuery, data: performanceRows });
    mocks.captureChartAsPng.mockRejectedValue(new Error('chart-capture: boom'));
    renderResults();
    await userEvent.click(screen.getByRole('button', { name: 'Exportar PDF' }));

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
});
