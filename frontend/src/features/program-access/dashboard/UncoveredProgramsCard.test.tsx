import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import { getProgramAccessApi } from '../api/programAccessApiSelector';
import type { TrainerAuthorization } from '../api/types';
import { UncoveredProgramsCard } from './UncoveredProgramsCard';

const programs = [
  { id: 'p1', name: 'Fuerza y potencia' },
  { id: 'p2', name: 'Rendimiento atlético' },
  { id: 'p3', name: 'Recuperación activa' },
];

/** In effect since 2026 with no end, so it counts whatever day the test runs. */
function authorization(programId: string, scope: 'generate' | 'both'): TrainerAuthorization {
  return {
    trainerId: 't1',
    trainerName: 'Marcos García',
    programId,
    programName: programId,
    scope,
    startDate: '2026-01-01',
    endDate: null,
  };
}

function mockData(authorizations: TrainerAuthorization[]) {
  const api = getProgramAccessApi();
  vi.spyOn(api, 'getOptions').mockResolvedValue({ trainers: [], clients: [], programs });
  vi.spyOn(api, 'listAuthorizations').mockResolvedValue(authorizations);
}

function renderCard() {
  return renderWithQueryClient(
    <MemoryRouter>
      <UncoveredProgramsCard />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UncoveredProgramsCard', () => {
  it('lista los programas con lo que les falta y enlaza a Autorizaciones', async () => {
    mockData([authorization('p1', 'both'), authorization('p3', 'generate')]);
    renderCard();

    const athletic = (await screen.findByText('Rendimiento atlético')).closest('li');
    const recovery = screen.getByText('Recuperación activa').closest('li');
    if (athletic === null || recovery === null) throw new Error('Missing program rows');

    expect(within(athletic).getByText('Sin entrenador que genere')).toBeInTheDocument();
    expect(within(athletic).getByText('Sin jefe de sala que valide')).toBeInTheDocument();
    expect(within(recovery).queryByText('Sin entrenador que genere')).not.toBeInTheDocument();
    expect(within(recovery).getByText('Sin jefe de sala que valide')).toBeInTheDocument();
    expect(screen.queryByText('Fuerza y potencia')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Autorizaciones' })).toHaveAttribute(
      'href',
      '/authorizations',
    );
  });

  it('pinta los avisos como en el prototipo: icono rojo y texto normal', async () => {
    mockData([authorization('p1', 'both'), authorization('p3', 'generate')]);
    renderCard();

    const chip = (await screen.findAllByText('Sin jefe de sala que valide'))[0];
    expect(chip).toHaveClass('chip');
    expect(chip?.querySelector('svg')).toHaveClass('chipIcon');
    expect(chip?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('cuando todo está cubierto muestra el mensaje vacío', async () => {
    mockData(programs.map((program) => authorization(program.id, 'both')));
    renderCard();

    expect(
      await screen.findByText('Todos los programas tienen entrenadores autorizados.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
