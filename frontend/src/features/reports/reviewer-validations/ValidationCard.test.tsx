import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';
import { ValidationCard } from './ValidationCard';

const t = messages.reports.rep03;

const mockRow: Rep03Result = {
  idValidation: 501,
  idRoutine: 1001,
  idReviewer: 'user-chief@forjafit.demo',
  reviewerName: 'Ana Lorente',
  validationDate: '2026-12-01',
  decision: 'APPROVED',
  observations: 'Buena progresión de cargas, mantener el volumen.',
};

const mockRowRejected: Rep03Result = {
  idValidation: 502,
  idRoutine: 1007,
  idReviewer: 'user-chief@forjafit.demo',
  reviewerName: 'Ana Lorente',
  validationDate: '2026-12-05',
  decision: 'REJECTED',
  observations: 'Demasiado volumen de cardio para el objetivo del programa.',
};

const mockRowNoObs: Rep03Result = {
  idValidation: 503,
  idRoutine: 1004,
  idReviewer: 'user-chief@forjafit.demo',
  reviewerName: 'Ana Lorente',
  validationDate: '2026-12-08',
  decision: 'APPROVED',
  observations: null,
};

function renderCard(row: Rep03Result, canViewRoutine = true) {
  return render(
    <MemoryRouter>
      <ValidationCard row={row} canViewRoutine={canViewRoutine} />
    </MemoryRouter>,
  );
}

describe('ValidationCard', () => {
  it('renders approved card with check icon and green badge', () => {
    renderCard(mockRow);
    expect(screen.getByText(`Rutina #${mockRow.idRoutine}`)).toBeInTheDocument();
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
    expect(screen.getByText(new RegExp(t.datePrefix))).toBeInTheDocument();
    expect(screen.getByText('Buena progresión de cargas, mantener el volumen.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: t.viewRoutineAria(mockRow.idRoutine) })).toBeInTheDocument();
  });

  it('renders rejected card with X icon and red badge', () => {
    renderCard(mockRowRejected);
    expect(screen.getByText(`Rutina #${mockRowRejected.idRoutine}`)).toBeInTheDocument();
    expect(screen.getByText('Rechazada')).toBeInTheDocument();
    expect(screen.getByText('Demasiado volumen de cardio para el objetivo del programa.')).toBeInTheDocument();
  });

  it('shows "Sin observaciones" when observations is null', () => {
    renderCard(mockRowNoObs);
    expect(screen.getByText(t.noObservations)).toBeInTheDocument();
  });

  it('does not show "Ver rutina" link when canViewRoutine is false', () => {
    renderCard(mockRow, false);
    expect(screen.queryByRole('link', { name: t.viewRoutineAria(mockRow.idRoutine) })).not.toBeInTheDocument();
  });

  it('shows "Ver más" toggle for long observations', () => {
    const longObsRow: Rep03Result = {
      ...mockRow,
      observations: 'A'.repeat(200),
    };
    renderCard(longObsRow);
    expect(screen.getByRole('button', { name: t.toggleMore })).toBeInTheDocument();
  });

  it('expands observations when "Ver más" is clicked', () => {
    const longObsRow: Rep03Result = {
      ...mockRow,
      observations: 'A'.repeat(200),
    };
    renderCard(longObsRow);
    const toggle = screen.getByRole('button', { name: t.toggleMore });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: t.toggleLess })).toBeInTheDocument();
  });
});