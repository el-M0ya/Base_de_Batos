import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders } from '../../../test/test-utils';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineCreatorView } from './RoutineCreatorView';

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

const creatorNames = new Map([[10, 'Carlos Gómez']]);

function renderView(props: {
  routines: readonly RoutineSummary[];
  creatorNames: ReadonlyMap<number, string>;
  isLoading: boolean;
  hasLoadError: boolean;
  canCreate: boolean;
}) {
  return renderWithProviders(
    <MemoryRouter>
      <RoutineCreatorView programNames={new Map()} {...props} />
    </MemoryRouter>,
  );
}

describe('RoutineCreatorView', () => {
  it('renders header with training eyebrow, title and subtitle', () => {
    renderView({ routines, creatorNames, isLoading: false, hasLoadError: false, canCreate: true });

    expect(screen.getByText('Entrenamiento')).toBeInTheDocument(); // eyebrow
    expect(screen.getByText('Mis rutinas')).toBeInTheDocument(); // title
    expect(screen.getByText('Consulta el estado de las rutinas que creaste.')).toBeInTheDocument(); // subtitle
  });

  it('renders the card list with routines', () => {
    renderView({ routines, creatorNames, isLoading: false, hasLoadError: false, canCreate: true });

    expect(screen.getByRole('list', { name: 'Rutinas creadas por ti' })).toBeInTheDocument();
    expect(screen.getByText('Rutina demo 1001')).toBeInTheDocument();
    expect(screen.getByText('Rutina demo 1004')).toBeInTheDocument();
  });

  it('shows loading state when isLoading is true', () => {
    renderView({
      routines: [],
      creatorNames,
      isLoading: true,
      hasLoadError: false,
      canCreate: true,
    });

    expect(screen.getByRole('status')).toHaveTextContent('Cargando tus rutinas…');
  });

  it('shows error alert when hasLoadError is true', () => {
    renderView({
      routines: [],
      creatorNames,
      isLoading: false,
      hasLoadError: true,
      canCreate: true,
    });

    expect(screen.getByText('No se pudieron cargar tus rutinas.')).toBeInTheDocument();
  });

  it('shows empty state when no routines and not loading', () => {
    renderView({
      routines: [],
      creatorNames,
      isLoading: false,
      hasLoadError: false,
      canCreate: true,
    });

    expect(screen.getByText('Aún no has creado rutinas')).toBeInTheDocument();
    expect(screen.getByText('Tus rutinas generadas aparecerán aquí.')).toBeInTheDocument();
  });

  it('shows not authorized when canCreate is false', () => {
    renderView({ routines, creatorNames, isLoading: false, hasLoadError: false, canCreate: false });

    expect(screen.getByText('No tienes permiso para acceder a esta página.')).toBeInTheDocument();
  });
});
