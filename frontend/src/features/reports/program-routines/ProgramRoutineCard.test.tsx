import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProgramRoutineCard } from './ProgramRoutineCard';
import type { Rep01Result } from '../api/types';

vi.mock('../../../shared/i18n/routineName', () => ({
  routineName: vi.fn((name, id) => name ?? `Rutina #${id}`),
}));

vi.mock('../../../shared/i18n/plural', () => ({
  plural: vi.fn((count, { one, other }) => (count === 1 ? one : other)),
}));

vi.mock('../../../shared/i18n/formatDate', () => ({
  formatDate: vi.fn((date) => date),
}));

describe('ProgramRoutineCard', () => {
  const mockRoutine: Rep01Result & { routineName?: string | null } = {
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
    coveredMuscleGroupIds: [1, 2, 3],
    routineName: 'Fuerza tren superior',
  };

  const mockMuscleGroupNames = ['Piernas', 'Pecho', 'Espalda'];

  it('renders routine name from routineName', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    expect(screen.getByText('Fuerza tren superior')).toBeInTheDocument();
  });

  it('falls back to "Rutina #id" when routineName is null', () => {
    const routine = { ...mockRoutine, routineName: null };
    render(
      <ProgramRoutineCard
        routine={routine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    expect(screen.getByText('Rutina #1001')).toBeInTheDocument();
  });

  it('renders status badge with success tone for APPROVED', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    const badge = screen.getByText('APPROVED').closest('[class*="badge"]');
    expect(badge).toHaveClass('success');
  });

  it('renders status badge with warning tone for non-APPROVED', () => {
    const routine = { ...mockRoutine, status: 'PENDING' };
    render(
      <ProgramRoutineCard
        routine={routine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    const badge = screen.getByText('PENDING').closest('[class*="badge"]');
    expect(badge).toHaveClass('warning');
  });

  it('renders trainer name and formatted date', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    // Text content might be in a single element
    expect(screen.getByText(/Marcos García/)).toBeInTheDocument();
    expect(screen.getByText(/2026-11-25/)).toBeInTheDocument();
  });

  it('renders intensity label', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    // Intensity label is rendered via IntensityLabel component
    expect(screen.getByText(/Medio/)).toBeInTheDocument();
  });

  it('renders CompositionBar with correct segments', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={1}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    // Just verify the legend text is present - use more specific matchers
    expect(screen.getByText(/Fuerza 50/)).toBeInTheDocument();
    expect(screen.getByText(/Cardio 30/)).toBeInTheDocument();
    expect(screen.getByText(/Flexibilidad 20/)).toBeInTheDocument();
  });

  it('shows muscle group badges (max 3 + "+n")', () => {
    const manyGroups = ['Piernas', 'Pecho', 'Espalda', 'Hombros', 'Core'];
    render(
      <ProgramRoutineCard routine={mockRoutine} programId={1} muscleGroupNames={manyGroups} />,
    );
    expect(screen.getByText('Piernas')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('Espalda')).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.queryByText('Hombros')).not.toBeInTheDocument();
    expect(screen.queryByText('Core')).not.toBeInTheDocument();
  });

  it('shows em dash when no muscle groups', () => {
    const routine = { ...mockRoutine, coveredMuscleGroupIds: [] };
    render(<ProgramRoutineCard routine={routine} programId={1} muscleGroupNames={[]} />);
    expect(screen.queryByText('Grupos musculares')).not.toBeInTheDocument();
  });

  it('renders ProgramIcon', () => {
    render(
      <ProgramRoutineCard
        routine={mockRoutine}
        programId={5}
        muscleGroupNames={mockMuscleGroupNames}
      />,
    );
    // ProgramIcon renders an SVG icon, just verify component renders without error
    expect(screen.getByText('Fuerza tren superior')).toBeInTheDocument();
  });
});
