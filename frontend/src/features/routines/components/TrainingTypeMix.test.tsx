import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrainingTypeMix } from './TrainingTypeMix';

function shares() {
  const legend = within(screen.getByRole('list', { name: 'Reparto por tipo de ejercicio' }));
  // Intl puts a non-breaking space before "%".
  return legend.getAllByRole('listitem').map((item) => item.textContent?.replace(/\s/g, ' '));
}

describe('TrainingTypeMix', () => {
  it('reads database percentages', () => {
    render(<TrainingTypeMix strength={60} cardio={20} flexibility={20} />);
    expect(shares()).toEqual(['Fuerza60 %', 'Cardio20 %', 'Flexibilidad20 %']);
  });

  it('also reads fractions', () => {
    render(<TrainingTypeMix strength={0.75} cardio={0.25} flexibility={0} />);
    expect(shares()).toEqual(['Fuerza75 %', 'Cardio25 %', 'Flexibilidad0 %']);
  });
});
