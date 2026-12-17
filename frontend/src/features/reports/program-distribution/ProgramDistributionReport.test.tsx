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
  captureExport: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../api/useReportsData', () => ({
  useProgramDistributions: mocks.useProgramDistributions,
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

function row(overrides: Partial<ProgramDistributionRow>): ProgramDistributionRow {
  return {
    programId: 1,
    programName: 'Fuerza general',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    intensityLevel: 'HIGH',
    exerciseCount: 8,
    routineCount: 2,
    programRoutineCount: 3,
    balanceCriteriaMet: null,
    balanceStatus: 'CRITERIA_UNSPECIFIED',
    ...overrides,
  };
}

const rows: ProgramDistributionRow[] = [
  row({}),
  row({ muscleGroupId: 2, muscleGroupName: 'Espalda', intensityLevel: 'MEDIUM', exerciseCount: 4 }),
  row({
    programId: 2,
    programName: 'Movilidad',
    muscleGroupId: 3,
    muscleGroupName: 'Cadera',
    intensityLevel: 'LOW',
    exerciseCount: 5,
    routineCount: 1,
    programRoutineCount: 1,
  }),
  row({
    programId: 3,
    programName: 'Acondicionamiento',
    muscleGroupId: null,
    muscleGroupName: null,
    intensityLevel: null,
    exerciseCount: 0,
    routineCount: 0,
    programRoutineCount: 0,
  }),
  row({
    programId: 4,
    programName: 'Zancadas',
    muscleGroupId: 1,
    muscleGroupName: 'Piernas',
    exerciseCount: 2,
    routineCount: 1,
    programRoutineCount: 1,
  }),
];

const t = messages.reports.programDistribution;

const readyQuery = {
  data: rows,
  isPending: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
};

function renderReport() {
  const report = findReport('rep-05');
  if (report === undefined) throw new Error('REP-05 is missing from the report registry.');
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter>
        <ProgramDistributionReport report={report} />
      </MemoryRouter>,
    ),
  };
}

function cards() {
  return within(screen.getByRole('list', { name: t.cardsLabel }))
    .getAllByRole('article')
    .map((card) => within(card).getByRole('heading', { level: 3 }).textContent);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,abc');
  mocks.useProgramDistributions.mockReturnValue(readyQuery);
});

describe('ProgramDistributionReport', () => {
  it('compares the first two programs with approved routines by default', () => {
    renderReport();

    // "Acondicionamiento" comes first by name but has no approved routines.
    expect(cards()).toEqual(['Fuerza general', 'Movilidad']);
    expect(screen.getByRole('button', { name: t.removeProgram('Fuerza general') })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows approved routines, exercises, intensity and muscle groups on each card', () => {
    renderReport();

    const card = within(screen.getByRole('article', { name: 'Fuerza general' }));
    expect(card.getByText('3 rutinas aprobadas · 12 ejercicios')).toBeInTheDocument();
    const intensity = card.getByRole('list', { name: t.intensityLegend('Fuerza general') });
    expect(within(intensity).getByText('Alta').nextElementSibling).toHaveTextContent('8');
    expect(within(intensity).getByText('Media').nextElementSibling).toHaveTextContent('4');
    const groups = card.getByRole('list', { name: t.muscleGroupsLegend('Fuerza general') });
    expect(
      within(groups)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Piernas8', 'Espalda4']);
    expect(card.getByText(t.balancePending)).toBeInTheDocument();
  });

  it('adds up to four programs and removes them', async () => {
    const { user } = renderReport();

    const add = screen.getByRole('combobox', { name: t.addProgram });
    await user.selectOptions(add, 'Acondicionamiento');
    await user.selectOptions(add, 'Zancadas');

    expect(cards()).toEqual(['Acondicionamiento', 'Fuerza general', 'Movilidad', 'Zancadas']);
    expect(screen.getByRole('article', { name: 'Acondicionamiento' })).toHaveTextContent(
      t.noApprovedRoutines,
    );
    expect(add).toBeDisabled();

    await user.click(screen.getByRole('button', { name: t.removeProgram('Movilidad') }));
    expect(cards()).toEqual(['Acondicionamiento', 'Fuerza general', 'Zancadas']);
    expect(add).toBeEnabled();
  });

  it('sorts the cards by approved routines', async () => {
    const { user } = renderReport();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar por' }), 'routineCount');

    expect(cards()).toEqual(['Fuerza general', 'Movilidad']);
    await user.click(screen.getByRole('button', { name: /ascendente|descendente/i }));
    expect(cards()).toEqual(['Movilidad', 'Fuerza general']);
  });

  it('keeps the program picker in place while loading', () => {
    mocks.useProgramDistributions.mockReturnValue({
      ...readyQuery,
      data: undefined,
      isPending: true,
    });
    renderReport();

    const add = screen.getByRole('combobox', { name: t.addProgram });
    expect(add).toBeDisabled();
    expect(screen.getByRole('option', { name: t.loadingPrograms })).toBeInTheDocument();
  });

  it('asks for a program when the user removes every one', async () => {
    const { user } = renderReport();

    await user.click(screen.getByRole('button', { name: t.removeProgram('Fuerza general') }));
    await user.click(screen.getByRole('button', { name: t.removeProgram('Movilidad') }));

    expect(screen.getByRole('heading', { name: t.noProgramsSelectedTitle })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: messages.pdfExport.button }),
    ).not.toBeInTheDocument();
  });

  it('exports the rows of the compared programs with an image of the cards', async () => {
    const { user } = renderReport();

    await user.click(screen.getByRole('button', { name: messages.pdfExport.button }));

    const options = mocks.captureExport.mock.calls[0]?.[0];
    expect(options.subtitle).toBe(
      `${t.pdfSubtitle} · ${t.pdfProgramsSubtitle('Fuerza general, Movilidad')}`,
    );
    expect(options.table.head).toEqual(Object.values(t.pdfColumns));
    expect(options.table.body).toEqual([
      ['Fuerza general', 'Espalda', 'Media', '4', '2'],
      ['Fuerza general', 'Piernas', 'Alta', '8', '2'],
      ['Movilidad', 'Cadera', 'Baja', '5', '1'],
    ]);
    expect(options.chartImage).toBe('data:image/png;base64,abc');
  });

  it('shows the empty state when there are no programs', () => {
    mocks.useProgramDistributions.mockReturnValue({ ...readyQuery, data: [] });
    renderReport();

    expect(screen.getByRole('heading', { name: messages.reports.detail.emptyTitle })).toBeVisible();
  });
});
