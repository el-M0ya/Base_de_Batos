import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { RecordCard } from './RecordCard';
import { RecordList } from './RecordList';

describe('RecordList', () => {
  it('shows the count above a named list of cards', () => {
    renderWithProviders(
      <RecordList label="Sedes" count="2 sedes">
        <RecordCard leading={<span>icono</span>} title="Sede Centro" />
        <RecordCard leading={<span>icono</span>} title="Sede Norte" />
      </RecordList>,
    );

    expect(screen.getByText('2 sedes')).toHaveClass('count');
    const list = screen.getByRole('list', { name: 'Sedes' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });
});

describe('RecordCard', () => {
  it('shows the icon, the title with the gray text under it and the element on the right', () => {
    renderWithProviders(
      <ul>
        <RecordCard
          leading={<span>icono</span>}
          title="Sede Centro"
          subtitle="Calle 23"
          trailing={<button type="button">Acciones de Sede Centro</button>}
        />
      </ul>,
    );

    const title = screen.getByText('Sede Centro');
    expect(title).toHaveClass('title');
    expect(title.nextElementSibling).toHaveTextContent('Calle 23');
    expect(title.nextElementSibling).toHaveClass('subtitle');
    const card = screen.getByRole('listitem');
    expect(card).toHaveTextContent('icono');
    expect(
      within(card).getByRole('button', { name: 'Acciones de Sede Centro' }),
    ).toBeInTheDocument();
  });

  it('puts the gray note in the header, under the element on the right', () => {
    renderWithProviders(
      <ul>
        <RecordCard
          leading={<span>icono</span>}
          title="Pecho"
          trailing={<button type="button">Acciones de Pecho</button>}
          note="Creado el 1 ene 2026"
        />
      </ul>,
    );

    const note = screen.getByText('Creado el 1 ene 2026');
    expect(note).toHaveClass('note');
    expect(note.parentElement).toHaveClass('cardHeader', 'withNote');
    expect(note.previousElementSibling).toContainElement(
      screen.getByRole('button', { name: 'Acciones de Pecho' }),
    );
  });

  it('shows the details in a row below the header', () => {
    renderWithProviders(
      <ul>
        <RecordCard leading={<span>icono</span>} title="Fuerza" details={<span>Pecho</span>} />
      </ul>,
    );

    const details = screen.getByText('Pecho').parentElement;
    expect(details).toHaveClass('details');
    expect(details?.previousElementSibling).toHaveClass('cardHeader');
  });

  it('leaves out the subtitle, the note and the details row when there is nothing to show', () => {
    renderWithProviders(
      <ul>
        <RecordCard leading={<span>icono</span>} title="Solo título" />
      </ul>,
    );

    const card = screen.getByRole('listitem');
    expect(card.querySelector('.subtitle')).not.toBeInTheDocument();
    expect(card.querySelector('.note')).not.toBeInTheDocument();
    expect(card.querySelector('.withNote')).not.toBeInTheDocument();
    expect(card.querySelector('.details')).not.toBeInTheDocument();
  });

  it('shows the aside label next to the title', () => {
    renderWithProviders(
      <ul>
        <RecordCard leading={<span>icono</span>} title="Rutina #1002" titleAside="Fuerza" />
      </ul>,
    );

    expect(screen.getByText('Fuerza')).toHaveClass('titleAside');
    expect(screen.getByText('Fuerza').previousElementSibling).toHaveTextContent('Rutina #1002');
  });
});
