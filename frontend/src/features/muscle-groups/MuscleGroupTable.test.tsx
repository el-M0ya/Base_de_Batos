import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '../../test/test-utils';
import { MuscleGroupTable } from './MuscleGroupTable';

const groups = [
  {
    id: 'group-1',
    name: 'Pecho',
    description: 'Músculos pectorales.',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

describe('MuscleGroupTable', () => {
  it('renders catalog data and a "⋯" menu per row', async () => {
    const onEdit = vi.fn();
    const { user } = renderWithProviders(
      <MuscleGroupTable data={groups} onEdit={onEdit} onDelete={vi.fn()} />,
    );

    expect(
      screen.getByRole('table', { name: 'Catálogo de grupos musculares' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('Músculos pectorales.')).toBeInTheDocument();
    const created = new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(
      new Date('2026-01-01T00:00:00.000Z'),
    );
    expect(screen.getByText(created)).toHaveClass('date');
    expect(screen.queryByRole('button', { name: 'Editar registro 1' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Acciones de Pecho' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));

    expect(onEdit).toHaveBeenCalledWith(groups[0]);
  });
});
