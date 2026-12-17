import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProgramRoutineCard } from './ProgramRoutineCard';
import type { Rep01Result } from '../api/types';

vi.mock('../../../shared/i18n/formatDate', () => ({
  formatDate: vi.fn((date) => date),
}));

describe('ProgramRoutineCard', () => {
  const mockRoutine: Rep01Result = {
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-11-25',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 0.3,
    strengthRatio: 0.5,
    flexibilityRatio: 0.2,
    coveredMuscleGroupIds: [2, 3],
    routineName: 'Fuerza tren superior',
  };

  const muscleGroupMap = new Map<string, string>([
    ['1', 'Piernas'],
    ['2', 'Pecho'],
    ['3', 'Espalda'],
    ['4', 'Hombros'],
    ['5', 'Core'],
  ]);

  function renderCard(routine: Rep01Result = mockRoutine) {
    return render(
      <ProgramRoutineCard routine={routine} programId={1} muscleGroupMap={muscleGroupMap} />,
    );
  }

  it('renders routine name from routineName', () => {
    renderCard();
    expect(screen.getByText('Fuerza tren superior')).toBeInTheDocument();
  });

  it('falls back to "Rutina #id" when routineName is null', () => {
    renderCard({ ...mockRoutine, routineName: null });
    expect(screen.getByText('Rutina #1001')).toBeInTheDocument();
  });

  it.each([
    ['APPROVED', 'Aprobada'],
    ['PENDING_REVIEW', 'Pendiente de revisión'],
    ['REJECTED', 'Rechazada'],
    ['DRAFT', 'Borrador'],
    ['REPLACED', 'Sustituida'],
  ] as const)('shows status %s as "%s"', (status, label) => {
    renderCard({ ...mockRoutine, status });
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByText(status)).not.toBeInTheDocument();
  });

  it('renders trainer name and formatted date', () => {
    renderCard();
    expect(screen.getByText(/Marcos García/)).toBeInTheDocument();
    expect(screen.getByText(/2026-11-25/)).toBeInTheDocument();
  });

  it('renders intensity label and exercise count', () => {
    renderCard();
    expect(screen.getByText(/Medio/)).toBeInTheDocument();
    expect(screen.getByText('8 ejercicios')).toBeInTheDocument();
  });

  it('renders CompositionBar with correct segments', () => {
    renderCard();
    expect(screen.getByText(/Fuerza 50/)).toBeInTheDocument();
    expect(screen.getByText(/Cardio 30/)).toBeInTheDocument();
    expect(screen.getByText(/Flexibilidad 20/)).toBeInTheDocument();
  });

  it("shows the routine's own muscle groups, not the catalog", () => {
    renderCard();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('Espalda')).toBeInTheDocument();
    expect(screen.queryByText('Piernas')).not.toBeInTheDocument();
  });

  it('shows two cards with different muscle groups', () => {
    render(
      <>
        <ProgramRoutineCard routine={mockRoutine} programId={1} muscleGroupMap={muscleGroupMap} />
        <ProgramRoutineCard
          routine={{ ...mockRoutine, idRoutine: 1002, coveredMuscleGroupIds: [1, 5] }}
          programId={1}
          muscleGroupMap={muscleGroupMap}
        />
      </>,
    );
    const [first, second] = screen.getAllByRole('article');
    expect(first).toHaveTextContent('Pecho');
    expect(first).not.toHaveTextContent('Core');
    expect(second).toHaveTextContent('Piernas');
    expect(second).toHaveTextContent('Core');
    expect(second).not.toHaveTextContent('Pecho');
  });

  it('shows at most 3 muscle groups plus "+n"', () => {
    renderCard({ ...mockRoutine, coveredMuscleGroupIds: [1, 2, 3, 4, 5] });
    expect(screen.getByText('Piernas')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('Espalda')).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.queryByText('Hombros')).not.toBeInTheDocument();
  });

  it('shows "#id" for a muscle group missing from the catalog', () => {
    renderCard({ ...mockRoutine, coveredMuscleGroupIds: [99] });
    expect(screen.getByText('#99')).toBeInTheDocument();
  });

  it('hides the muscle group row when the routine covers none', () => {
    renderCard({ ...mockRoutine, coveredMuscleGroupIds: [] });
    expect(screen.queryByText('Grupos musculares')).not.toBeInTheDocument();
  });
});
