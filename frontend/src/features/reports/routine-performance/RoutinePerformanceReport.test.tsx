import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, waitFor, within } from '../../../test/test-utils';
import { messages } from '../../../shared/i18n/messages';
import { findReport, type ReportDefinition } from '../components/reportsRegistry';
import { RoutinePerformanceReport } from './RoutinePerformanceReport';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));

const t = messages.reports.routinePerformance;

function rep04(): ReportDefinition {
  const report = findReport('rep-04');
  if (report === undefined) throw new Error('REP-04 is missing from the registry.');
  return report;
}

function renderAs(role: 'administrator' | 'trainer' | 'client', id = `user-${role}`) {
  mocks.useAuth.mockReturnValue({ user: { id, role } });
  return renderWithQueryClient(
    <MemoryRouter>
      <RoutinePerformanceReport report={rep04()} />
    </MemoryRouter>,
  );
}

/** Value of a summary tile, found by its label (a `dt`). */
function tile(label: string): HTMLElement | null {
  const term = screen.getAllByText(label).find((element) => element.tagName === 'DT');
  return (term?.nextElementSibling as HTMLElement | null) ?? null;
}

function clientCardNames(): string[] {
  const list = screen.getByRole('list', { name: t.clientsLabel });
  return within(list)
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent ?? '');
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exportToPdf.mockResolvedValue(undefined);
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
});

describe('REP-04 for staff', () => {
  it('preselects the first program and its newest approved routine and loads it', async () => {
    renderAs('administrator');

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Fuerza tren superior' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(t.programLabel)).toHaveDisplayValue('Fuerza general');
    const routineSelect = screen.getByLabelText(t.routineLabel);
    expect(routineSelect).toHaveDisplayValue(/^Fuerza tren superior · /);
    // Pending routines are not offered: only approved ones are assigned to clients.
    expect(within(routineSelect).queryByText(/Fuerza tren inferior/)).not.toBeInTheDocument();

    expect(tile(t.tiles.clients)).toHaveTextContent('5');
    expect(tile(t.tiles.sessions)).toHaveTextContent('56');
    expect(tile(t.tiles.averageCompletion)).toHaveTextContent(/60\s%/);
    expect(tile(t.tiles.withoutSessions)).toHaveTextContent('1');
    expect(screen.getByText(/^Media 60\s%$/)).toBeInTheDocument();

    expect(clientCardNames()).toEqual([
      'Laura Pérez',
      'Carlos Ruiz',
      'Marta Gil',
      'Elena Valdés',
      'Pedro Sanz',
    ]);
    expect(screen.getByText(t.noSessionsYet)).toBeInTheDocument();
  });

  it('shows an empty state when nobody has the routine assigned', async () => {
    const { user } = renderAs('administrator');
    const routineSelect = await screen.findByLabelText(t.routineLabel);
    await waitFor(() => expect(routineSelect).toBeEnabled());

    await user.selectOptions(routineSelect, '1002');

    expect(await screen.findByText(t.noClientsTitle)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /ligera/ })).toBeInTheDocument();
  });

  it('disables the routine select for a program without approved routines', async () => {
    const { user } = renderAs('administrator');
    const programSelect = await screen.findByLabelText(t.programLabel);
    await waitFor(() => expect(programSelect).toBeEnabled());

    await user.selectOptions(programSelect, '3');

    expect(await screen.findByText(t.noApprovedRoutinesDescription)).toBeInTheDocument();
    const routineSelect = screen.getByLabelText(t.routineLabel);
    expect(routineSelect).toBeDisabled();
    expect(routineSelect).toHaveDisplayValue(t.noApprovedRoutinesPlaceholder);
    // The filter bar stays where it was.
    expect(screen.getByLabelText(t.programLabel)).toHaveDisplayValue('Acondicionamiento general');
  });

  it('sorts by client name and exports the PDF in the shown order with names', async () => {
    const { user } = renderAs('trainer');
    await screen.findByRole('heading', { level: 2, name: 'Fuerza tren superior' });

    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'clientName');
    expect(clientCardNames()).toEqual([
      'Carlos Ruiz',
      'Elena Valdés',
      'Laura Pérez',
      'Marta Gil',
      'Pedro Sanz',
    ]);

    await user.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    await waitFor(() => expect(mocks.exportToPdf).toHaveBeenCalledTimes(1));
    const options = mocks.exportToPdf.mock.calls[0]?.[0];
    expect(options.subtitle).toBe('Fuerza · Fuerza tren superior · Alto');
    expect(options.table.head).toEqual(['Cliente', 'Sesiones', 'Completadas', 'Finalización']);
    expect(options.table.body.map((cells: string[]) => cells[0])).toEqual([
      'Carlos Ruiz',
      'Elena Valdés',
      'Laura Pérez',
      'Marta Gil',
      'Pedro Sanz',
    ]);
    expect(options.chartImage).toBe('data:image/png;base64,abc');
  });
});

describe('REP-04 for clients', () => {
  it('shows their active routine and their own progress, without selectors', async () => {
    renderAs('client', 'user-client@forjafit.demo');

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Cuerpo completo · nivel medio' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(t.clientCompleted(17, 20))).toBeInTheDocument();
    expect(screen.getByText(/85\s%/)).toBeInTheDocument();
    expect(screen.queryByLabelText(t.routineLabel)).not.toBeInTheDocument();
    expect(screen.queryByText(t.comparisonTitle)).not.toBeInTheDocument();
  });

  it('keeps the no-active-routine state', async () => {
    renderAs('client', 'someone-else');

    expect(await screen.findByText(t.noActiveRoutineTitle)).toBeInTheDocument();
  });
});
