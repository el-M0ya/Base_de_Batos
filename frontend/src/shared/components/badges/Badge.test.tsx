import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { Badge } from './Badge';
import { BadgeList } from './BadgeList';

describe('Badge', () => {
  it.each(['success', 'warning', 'info', 'error', 'neutral'] as const)(
    'writes its text with the %s tone and a leading dot',
    (tone) => {
      renderWithProviders(<Badge tone={tone}>Texto</Badge>);

      expect(screen.getByText('Texto')).toHaveClass('badge', tone, 'dot');
    },
  );

  it('shows the icon instead of the dot', () => {
    renderWithProviders(
      <Badge tone="warning" icon={<svg data-testid="icon" aria-hidden="true" />}>
        Sin validador
      </Badge>,
    );

    const badge = screen.getByText('Sin validador');
    expect(within(badge).getByTestId('icon')).toBeInTheDocument();
    expect(badge).not.toHaveClass('dot');
  });
});

describe('BadgeList', () => {
  it('renders a named list with one green badge per item', () => {
    renderWithProviders(
      <BadgeList
        label="Programas inscritos"
        items={[
          { id: '1', name: 'Fuerza' },
          { id: '2', name: 'Movilidad' },
        ]}
      />,
    );

    const list = screen.getByRole('list', { name: 'Programas inscritos' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('Fuerza')).toHaveClass('success');
  });

  it('uses the given tone for every badge', () => {
    renderWithProviders(
      <BadgeList label="Faltan" tone="warning" items={[{ id: 1, name: 'Sin generador' }]} />,
    );

    expect(screen.getByText('Sin generador')).toHaveClass('warning');
  });
});
