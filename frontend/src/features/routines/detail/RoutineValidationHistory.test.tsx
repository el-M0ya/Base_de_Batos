import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import type { RoutineValidation } from '../../../shared/types/routine';

const validations: RoutineValidation[] = [
  {
    id: 5001,
    idRoutine: 1001,
    idReviewer: 20,
    decision: 'REJECTED',
    validationDate: '2026-11-26',
    observations: 'El descanso en press banca debe aumentarse a 120s.',
  },
  {
    id: 5002,
    idRoutine: 1001,
    idReviewer: 20,
    decision: 'APPROVED',
    validationDate: '2026-11-27',
  },
];

function renderView(overrides: Partial<{ validations: RoutineValidation[] }> = {}) {
  return render(<RoutineValidationHistory validations={overrides.validations ?? validations} />);
}

describe('RoutineValidationHistory', () => {
  it('renders validation history table', () => {
    renderView();
    expect(screen.getByText('Historial de revisiones')).toBeInTheDocument();
    expect(screen.getByText('#5001')).toBeInTheDocument();
    expect(screen.getByText('2026-11-26')).toBeInTheDocument();
    expect(screen.getByText('Rechazada')).toBeInTheDocument();
    expect(
      screen.getByText('El descanso en press banca debe aumentarse a 120s.'),
    ).toBeInTheDocument();
    expect(screen.getByText('#5002')).toBeInTheDocument();
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
  });

  it('shows empty state when no validations', () => {
    renderView({ validations: [] });
    expect(screen.getByText('Esta rutina no tiene revisiones registradas.')).toBeInTheDocument();
  });

  it('shows dash when observations are missing', () => {
    renderView();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
