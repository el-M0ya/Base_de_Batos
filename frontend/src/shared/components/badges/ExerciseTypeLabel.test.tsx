import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { ExerciseTypeLabel } from './ExerciseTypeLabel';

describe('ExerciseTypeLabel', () => {
  it.each([
    ['fuerza', 'Fuerza'],
    ['cardio', 'Cardio'],
    ['flexibilidad', 'Flexibilidad'],
  ] as const)('writes %s as "%s" after a dot of its color', (type, name) => {
    const { container } = renderWithProviders(<ExerciseTypeLabel type={type} />);

    expect(screen.getByText(name)).toBeInTheDocument();
    const dot = container.querySelector('.dot');
    expect(dot).toHaveClass(type);
    expect(dot).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps an unknown type as it comes, with a gray dot', () => {
    const { container } = renderWithProviders(<ExerciseTypeLabel type="equilibrio" />);

    expect(screen.getByText('equilibrio')).toBeInTheDocument();
    expect(container.querySelector('.dot')).toHaveClass('unknown');
  });
});
