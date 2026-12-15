import { describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders } from '../../test/test-utils';
import type { RoutineSummary } from '../../shared/types/routine';
import { RoutineReviewCardList } from './RoutineReviewCardList';

const firstRoutine: RoutineSummary = {
  id: 1002,
  name: 'Rutina demo 1002',
  idWorkoutProgram: 1,
  idTrainerCreator: 11,
  creationDate: '2026-11-26',
  status: 'PENDING_REVIEW',
};

const secondRoutine: RoutineSummary = {
  id: 1001,
  name: 'Rutina demo 1001',
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
};

const routines = [firstRoutine, secondRoutine];
const creatorNames = new Map([
  [10, 'Laura Pérez'],
  [11, 'Carlos Gómez'],
]);
const programNames = new Map([[1, 'Fuerza']]);

describe('RoutineReviewCardList', () => {
  it('renders one card per routine in the existing queue order with program, creator and date', () => {
    renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={routines}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading={false}
          canValidate
          onReview={vi.fn()}
        />
      </MemoryRouter>,
    );

    const list = screen.getByRole('list', { name: 'Rutinas pendientes de revisión' });
    const cards = within(list).getAllByRole('listitem');

    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent('Rutina demo 1002');
    expect(cards[1]).toHaveTextContent('Rutina demo 1001');
    expect(cards[0]).toHaveTextContent('FuerzaRutina demo 1002');
    expect(cards[0]).toHaveTextContent('Creada por Carlos Gómez');
    expect(cards[1]).toHaveTextContent('Creada por Laura Pérez');
    expect(within(list).queryByText(/Entrenador #10/)).not.toBeInTheDocument();
    expect(within(list).queryByText('Pendiente de revisión')).not.toBeInTheDocument();
    expect(within(list).getByText('Creada el 26 nov 2026')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('2 rutinas')).toBeInTheDocument();
  });

  it('shows loading state while the empty queue is loading', () => {
    renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={[]}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading
          canValidate
          onReview={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutinas pendientes…');
    expect(screen.queryByText('No hay rutinas pendientes de revisión')).not.toBeInTheDocument();
  });

  it('shows the localized empty state after an empty response', () => {
    renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={[]}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading={false}
          canValidate
          onReview={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: 'No hay rutinas pendientes de revisión' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Las rutinas que requieran revisión aparecerán aquí.'),
    ).toBeInTheDocument();
  });

  it('falls back to the program number when its name is unknown', () => {
    renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={[{ ...firstRoutine, idWorkoutProgram: 2 }]}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading={false}
          canValidate
          onReview={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Programa #2')).toBeInTheDocument();
  });

  it('links each card to the routine detail', () => {
    renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={routines}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading={false}
          canValidate
          onReview={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Ver la rutina Rutina demo 1002' })).toHaveAttribute(
      'href',
      '/routines/1002',
    );
    expect(screen.getByRole('link', { name: 'Ver la rutina Rutina demo 1001' })).toHaveAttribute(
      'href',
      '/routines/1001',
    );
  });

  it('runs the selected audit action for its routine', async () => {
    const onReview = vi.fn();
    const { user } = renderWithProviders(
      <MemoryRouter>
        <RoutineReviewCardList
          routines={[firstRoutine]}
          creatorNames={creatorNames}
          programNames={programNames}
          isLoading={false}
          canValidate
          onReview={onReview}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Auditar rutina' }));

    expect(onReview).toHaveBeenCalledWith(firstRoutine);
  });
});
