import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ApiError } from '../../../shared/api/apiError';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type { RoutineSummary } from '../../../shared/types/routine';
import { renderWithQueryClient, screen } from '../../../test/test-utils';
import { PendingReviewsCard } from './PendingReviewsCard';

function pendingRoutine(id: number): RoutineSummary {
  return {
    id,
    name: `Rutina demo ${id}`,
    idWorkoutProgram: 1,
    idTrainerCreator: 2,
    creationDate: '2026-12-01',
    status: 'PENDING_REVIEW',
  };
}

function renderCard() {
  return renderWithQueryClient(
    <MemoryRouter>
      <PendingReviewsCard />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PendingReviewsCard', () => {
  it('cuenta las rutinas pendientes y enlaza a la revisión', async () => {
    vi.spyOn(getRoutineApi(), 'listPending').mockResolvedValue([
      pendingRoutine(1),
      pendingRoutine(2),
      pendingRoutine(3),
    ]);
    renderCard();

    expect(await screen.findByText('rutinas esperan tu revisión')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Revisión de rutinas' })).toHaveAttribute(
      'href',
      '/routines/review',
    );
  });

  it('usa el singular con una sola rutina', async () => {
    vi.spyOn(getRoutineApi(), 'listPending').mockResolvedValue([pendingRoutine(1)]);
    renderCard();

    expect(await screen.findByText('rutina espera tu revisión')).toBeInTheDocument();
  });

  it('sin pendientes muestra el mensaje vacío y no enlaza', async () => {
    vi.spyOn(getRoutineApi(), 'listPending').mockResolvedValue([]);
    renderCard();

    expect(await screen.findByText('No hay rutinas pendientes de revisión.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('si falla permite reintentar', async () => {
    const listPending = vi
      .spyOn(getRoutineApi(), 'listPending')
      .mockRejectedValueOnce(new ApiError(500, 'Server error'))
      .mockResolvedValue([]);
    const { user } = renderCard();

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('No hay rutinas pendientes de revisión.')).toBeInTheDocument();
    expect(listPending).toHaveBeenCalledTimes(2);
  });
});
