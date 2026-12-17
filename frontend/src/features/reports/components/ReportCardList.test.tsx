import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReportCardList } from './ReportCardList';

interface Item {
  id: number;
  name: string;
}

function renderList(items: Item[]) {
  return (
    <ReportCardList<Item>
      items={items}
      ariaLabel="Lista"
      getKey={(item) => item.id}
      renderItem={({ item }) => <article>{item.name}</article>}
    />
  );
}

describe('ReportCardList', () => {
  it('renders one list item per item', () => {
    render(
      renderList([
        { id: 1, name: 'Uno' },
        { id: 2, name: 'Dos' },
      ]),
    );
    expect(screen.getByRole('list', { name: 'Lista' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders nothing when there are no items', () => {
    const { container } = render(renderList([]));
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps each card DOM node when the order changes', () => {
    const items = [
      { id: 1, name: 'Uno' },
      { id: 2, name: 'Dos' },
    ];
    const { rerender } = render(renderList(items));
    const first = screen.getByText('Uno');

    rerender(renderList([...items].reverse()));

    expect(screen.getByText('Uno')).toBe(first);
    expect(screen.getAllByRole('article').map((node) => node.textContent)).toEqual(['Dos', 'Uno']);
  });
});
