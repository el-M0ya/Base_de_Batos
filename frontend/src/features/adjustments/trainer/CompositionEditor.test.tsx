import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { CompositionEditor } from './CompositionEditor';
import { toDraft, type CompositionDraftRow, type CompositionErrors } from './compositionDraft';

const initialRows = toDraft([
  { exerciseId: 'a', exerciseName: 'Press de banca', sets: 4, repetitions: 10, restSeconds: 90 },
  { exerciseId: 'b', exerciseName: 'Fondos', sets: 3, repetitions: 12, restSeconds: 60 },
]);

/** Controlled host, as the resolution form uses the editor. */
function Host({ errors }: { errors?: CompositionErrors }) {
  const [rows, setRows] = useState<CompositionDraftRow[]>(initialRows);
  return <CompositionEditor rows={rows} onChange={setRows} errors={errors} />;
}

/** Exercise titles («1. Fondos»), in their current order. */
function titles(): string[] {
  // Each row is a `role="group"` named by its title.
  return screen
    .getAllByRole('group')
    .map((group) => within(group).getByText(/^\d+\. /).textContent ?? '');
}

describe('CompositionEditor', () => {
  it('disables the moves that make no sense', () => {
    renderWithProviders(<Host />);

    expect(screen.getByRole('button', { name: 'Subir Press de banca' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Bajar Fondos' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Bajar Press de banca' })).toBeEnabled();
  });

  it('reorders, edits and removes exercises', async () => {
    const { user } = renderWithProviders(<Host />);

    await user.click(screen.getByRole('button', { name: 'Bajar Press de banca' }));
    expect(titles()).toEqual(['1. Fondos', '2. Press de banca']);

    const bench = screen.getByRole('group', { name: '2. Press de banca' });
    const sets = within(bench).getByLabelText('Series');
    await user.clear(sets);
    await user.type(sets, '5');
    expect(sets).toHaveValue(5);

    await user.click(screen.getByRole('button', { name: 'Quitar Fondos' }));
    expect(titles()).toEqual(['1. Press de banca']);
    // A routine needs at least one exercise.
    expect(screen.getByRole('button', { name: 'Quitar Press de banca' })).toBeDisabled();
  });

  it('shows each error under the field of its exercise', () => {
    renderWithProviders(<Host errors={{ b: { restSeconds: 'Descanso no válido.' } }} />);

    const dips = screen.getByRole('group', { name: '2. Fondos' });
    expect(within(dips).getByText('Descanso no válido.')).toBeInTheDocument();
  });
});
