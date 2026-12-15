import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type { RoutineStatus, RoutineSummary } from '../../../shared/types/routine';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import { MyRoutinesCard } from './MyRoutinesCard';

function routine(id: number, status: RoutineStatus, creationDate: string): RoutineSummary {
  return {
    id,
    name: `Rutina demo ${id}`,
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate,
    status,
  };
}

function renderCard() {
  return renderWithQueryClient(
    <MemoryRouter>
      <MyRoutinesCard />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MyRoutinesCard', () => {
  it('cuenta las rutinas por estado y lista las tres más nuevas', async () => {
    vi.spyOn(getRoutineApi(), 'listByCreator').mockResolvedValue([
      routine(1, 'APPROVED', '2026-12-01'),
      routine(2, 'PENDING_REVIEW', '2026-12-10'),
      routine(3, 'REJECTED', '2026-12-05'),
      routine(4, 'APPROVED', '2026-12-12'),
    ]);
    renderCard();

    expect((await screen.findByText('Aprobadas')).nextElementSibling).toHaveTextContent('2');
    expect(screen.getByText('En revisión').nextElementSibling).toHaveTextContent('1');
    expect(screen.getByText('Rechazadas').nextElementSibling).toHaveTextContent('1');

    const list = screen.getByRole('list', { name: 'Tus rutinas más recientes' });
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/routines/4', '/routines/2', '/routines/3']);
    expect(screen.getByRole('link', { name: 'Ir a Mis rutinas' })).toHaveAttribute(
      'href',
      '/routines/creator',
    );
  });

  it('sin rutinas invita a generar la primera', async () => {
    vi.spyOn(getRoutineApi(), 'listByCreator').mockResolvedValue([]);
    renderCard();

    expect(await screen.findByText('Aún no has generado rutinas.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Generar una rutina' })).toHaveAttribute(
      'href',
      '/generate-routine',
    );
  });
});
