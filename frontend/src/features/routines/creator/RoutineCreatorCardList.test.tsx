import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { renderWithProviders } from '../../../test/test-utils';
import type { RoutineSummary } from '../../../shared/types/routine';
import { RoutineCreatorCardList } from './RoutineCreatorCardList';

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
  {
    id: 1005,
    name: 'Rutina demo 1005',
    idWorkoutProgram: 1,
    idTrainerCreator: 10,
    creationDate: '2026-11-15',
    status: 'APPROVED',
  },
];

const creatorNames = new Map([[10, 'Carlos Gómez']]);
const programNames = new Map([[1, 'Fuerza']]);

function renderCardList(props: {
  routines: readonly RoutineSummary[];
  creatorNames: ReadonlyMap<number, string>;
}) {
  return renderWithProviders(
    <MemoryRouter>
      <RoutineCreatorCardList programNames={programNames} {...props} />
    </MemoryRouter>,
  );
}

describe('RoutineCreatorCardList', () => {
  it('renders one card per routine in the given order with status and date', () => {
    renderCardList({ routines, creatorNames });

    const list = screen.getByRole('list', { name: 'Rutinas creadas por ti' });
    // ListCard renders as <a role="link">, so query by link role
    const cards = within(list).getAllByRole('link');

    expect(cards).toHaveLength(3);
    // Order preserved: 1001, 1004, 1005 (as passed in)
    expect(cards[0]).toHaveTextContent('Rutina demo 1001');
    expect(cards[1]).toHaveTextContent('Rutina demo 1004');
    expect(cards[2]).toHaveTextContent('Rutina demo 1005');

    // Program above the title, "Programa #id" when its name is unknown
    expect(cards[0]).toHaveTextContent('FuerzaRutina demo 1001');
    expect(cards[1]).toHaveTextContent('Programa #2Rutina demo 1004');

    // Creator name shown
    expect(cards[0]).toHaveTextContent('Creada por Carlos Gómez');
    expect(cards[1]).toHaveTextContent('Creada por Carlos Gómez');
    expect(cards[2]).toHaveTextContent('Creada por Carlos Gómez');

    // Status text (badges have aria-hidden SVG, so check text)
    expect(within(list).getAllByText('Pendiente de revisión')).toHaveLength(1);
    expect(within(list).getAllByText('Rechazada')).toHaveLength(1);
    expect(within(list).getAllByText('Aprobada')).toHaveLength(1);

    // Dates formatted
    expect(cards[0]).toHaveTextContent('Creada el 25 nov 2026');
    expect(cards[1]).toHaveTextContent('Creada el 20 nov 2026');
    expect(cards[2]).toHaveTextContent('Creada el 15 nov 2026');

    // No table
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    // Count
    expect(screen.getByText('3 rutinas')).toBeInTheDocument();

    // Each card links to detail page
    cards.forEach((card, index) => {
      // @ts-expect-error getByRole throws if not found, so link exists
      expect(card).toHaveAttribute('href', `/routines/${routines[index].id}`);
    });
  });

  it('shows count 0 when empty routines passed', () => {
    renderCardList({ routines: [], creatorNames });

    const list = screen.getByRole('list', { name: 'Rutinas creadas por ti' });
    const cards = within(list).queryAllByRole('link');
    expect(cards).toHaveLength(0);
    expect(screen.getByText('0 rutinas')).toBeInTheDocument();
  });

  it('falls back to "Entrenador #id" when creator name is missing', () => {
    const routinesNoNames: RoutineSummary[] = [
      {
        id: 1008,
        name: 'Rutina demo 1008',
        idWorkoutProgram: 1,
        idTrainerCreator: 999,
        creationDate: '2026-11-01',
        status: 'DRAFT',
      },
    ];

    renderCardList({ routines: routinesNoNames, creatorNames: new Map() });

    const list = screen.getByRole('list', { name: 'Rutinas creadas por ti' });
    const cards = within(list).getAllByRole('link');
    expect(cards[0]).toHaveTextContent('Entrenador #999');
  });
});
