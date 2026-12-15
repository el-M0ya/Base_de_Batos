import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders } from '../../../test/test-utils';
import type { AuthenticatedUser } from '../../../shared/types/roles';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineCreatorContainer } from './RoutineCreatorContainer';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useMyRoutines: vi.fn(),
  useAccountNames: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useRoutines', () => ({ useMyRoutines: mocks.useMyRoutines }));
vi.mock('../../../shared/hooks/useAccountNames', () => ({
  useAccountNames: mocks.useAccountNames,
}));
vi.mock('../../../shared/hooks/useAuthorizedRoutinePrograms', () => ({
  useAuthorizedRoutinePrograms: () => ({ data: [{ id: 1, name: 'Fuerza', canGenerate: true }] }),
}));

const routines: RoutineSummary[] = [
  {
    id: 1001,
    name: 'Rutina demo 1001',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-25',
    status: 'PENDING_REVIEW',
  },
  {
    id: 1004,
    name: 'Rutina demo 1004',
    idWorkoutProgram: 2,
    idTrainerCreator: 10,
    creationDate: '2026-11-20',
    status: 'REJECTED',
  },
];

const trainer: AuthenticatedUser = {
  id: '10',
  email: 'trainer@example.com',
  role: 'trainer',
  capabilities: { can_generate: true, can_validate: false },
};

const queryState = {
  data: routines,
  isLoading: false,
  error: null as Error | null,
};

beforeEach(() => {
  queryState.data = routines;
  queryState.isLoading = false;
  queryState.error = null;
});

function renderContainer(user: AuthenticatedUser | null = trainer) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useMyRoutines.mockReturnValue(queryState);
  mocks.useAccountNames.mockReturnValue(new Map([[10, 'Carlos Gómez']]));
  return renderWithProviders(
    <MemoryRouter>
      <RoutineCreatorContainer />
    </MemoryRouter>,
  );
}

describe('RoutineCreatorContainer', () => {
  it('loads routines and passes them to the view', () => {
    renderContainer();

    expect(screen.getByText('Mis rutinas')).toBeInTheDocument();
    expect(screen.getByText('Rutina demo 1001')).toBeInTheDocument();
    expect(screen.getByText('Rutina demo 1004')).toBeInTheDocument();
  });

  it('passes creator names to the view', () => {
    renderContainer();

    // Two routines, both created by trainer 10 → "Creada por Carlos Gómez" appears twice
    expect(screen.getAllByText('Creada por Carlos Gómez')).toHaveLength(2);
    expect(screen.getByText('Fuerza')).toBeInTheDocument();
  });

  it('shows loading state while query is loading', () => {
    queryState.isLoading = true;
    renderContainer();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando tus rutinas…');
  });

  it('shows error state when query fails', () => {
    queryState.error = new Error('Network error');
    renderContainer();

    expect(screen.getByText('No se pudieron cargar tus rutinas.')).toBeInTheDocument();
  });

  it('shows not authorized for non-trainer users', () => {
    const client: AuthenticatedUser = { ...trainer, role: 'client' };
    renderContainer(client);

    expect(screen.getByText('No tienes permiso para acceder a esta página.')).toBeInTheDocument();
  });

  it('shows not authorized for trainer without can_generate', () => {
    const trainerNoGen: AuthenticatedUser = {
      ...trainer,
      capabilities: { can_generate: false, can_validate: false },
    };
    renderContainer(trainerNoGen);

    expect(screen.getByText('No tienes permiso para acceder a esta página.')).toBeInTheDocument();
  });

  it('passes empty routines to view when query returns empty', () => {
    queryState.data = [];
    renderContainer();

    expect(screen.getByText('Aún no has creado rutinas')).toBeInTheDocument();
  });
});
