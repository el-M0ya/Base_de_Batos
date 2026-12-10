import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AuthenticatedUser } from '../../../shared/types/roles';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineCreatorView } from './RoutineCreatorView';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useResubmitRoutine: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../../routines-review/api/useRoutineReview', () => ({
  useResubmitRoutine: mocks.useResubmitRoutine,
}));

const routines: RoutineSummary[] = [
  {
    id: 1001,
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-25',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1004,
    idWorkoutProgram: 2,
    idTrainerCreator: 10,
    creationDate: '2026-11-20',
    status: 'REJECTED',
  },
];

const trainer = (id: string): AuthenticatedUser => ({
  id,
  email: `${id}@example.com`,
  role: 'trainer',
  capabilities: { can_generate: true, can_validate: false },
});

const mutationState = {
  error: null as Error | null,
  isPending: false,
  mutateAsync: vi.fn().mockResolvedValue(undefined),
};

beforeEach(() => {
  mutationState.error = null;
  mutationState.isPending = false;
  mutationState.mutateAsync.mockReset();
});

function renderView(user: AuthenticatedUser | null = trainer('10')) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useResubmitRoutine.mockReturnValue(mutationState);
  return render(<RoutineCreatorView routines={routines} loading={false} error={null} />);
}

describe('RoutineCreatorView', () => {
  it('renders creator routines list', () => {
    renderView();
    expect(screen.getByText('Rutinas')).toBeInTheDocument();
    expect(screen.getAllByText(/#1001/)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/#1004/)[0]).toBeInTheDocument();
  });

  it('shows resubmit button only for rejected routines', async () => {
    const user = userEvent.setup();
    renderView();

    // La rutina 1001 (pendiente) no debe tener botón de reenvío
    const pendingRow = screen.getAllByText(/#1001/)[0]?.closest('tr');
    expect(pendingRow?.querySelector('button')).toBeNull();

    // La rutina 1004 (rechazada) debe tener botón de reenvío
    await user.click(screen.getByText('Reenviar para revisión'));
    expect(screen.getByText('Confirmar reenvío')).toBeInTheDocument();
  });

  it('submits resubmission on confirm', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByText('Reenviar para revisión'));
    await user.click(screen.getByText('Confirmar reenvío'));

    await expect(mutationState.mutateAsync).toHaveBeenCalledWith({
      id: 1004,
      input: { id: 1004, observations: '' },
    });
  });

  it('shows not authorized for non-trainer users', () => {
    const user = { ...trainer('10'), role: 'client' as const };
    renderView(user);
    expect(screen.getByText('No tienes permiso para acceder a esta página.')).toBeInTheDocument();
  });
});
