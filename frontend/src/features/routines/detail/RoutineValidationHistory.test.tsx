import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import type { RoutineValidation } from '../../../shared/types/routine';

const validations: RoutineValidation[] = [
  {
    id: 5002,
    idRoutine: 1001,
    idReviewer: 20,
    decision: 'APPROVED',
    validationDate: '2026-11-27',
  },
  {
    id: 5001,
    idRoutine: 1001,
    idReviewer: 21,
    decision: 'REJECTED',
    validationDate: '2026-11-26',
    observations: 'El descanso en press banca debe aumentarse a 120s.',
  },
];

function renderHistory(items: RoutineValidation[] = validations) {
  return render(
    <RoutineValidationHistory
      validations={items}
      reviewerNames={new Map([[20, 'Andrés Rivero']])}
    />,
  );
}

describe('RoutineValidationHistory', () => {
  it('lists the reviews oldest first with decision, reviewer and date', () => {
    renderHistory();

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Rechazada');
    expect(items[0]).toHaveTextContent('por Revisor #21 · 26 nov 2026');
    expect(items[0]).toHaveTextContent('El descanso en press banca debe aumentarse a 120s.');
    expect(items[1]).toHaveTextContent('Aprobada');
    expect(items[1]).toHaveTextContent('por Andrés Rivero · 27 nov 2026');
  });

  it('leaves out the observations box when there are none', () => {
    renderHistory([validations[0] as RoutineValidation]);
    expect(document.querySelector('blockquote')).toBeNull();
  });

  it('explains a routine without reviews', () => {
    renderHistory([]);
    expect(screen.getByText('Esta rutina todavía no tiene revisiones.')).toBeInTheDocument();
  });
});
