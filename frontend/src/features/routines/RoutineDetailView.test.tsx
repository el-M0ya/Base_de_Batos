import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Routine } from '../../shared/types/routine';
import { RoutineDetailView } from './RoutineDetailView';

const routine: Routine = {
  id: 1001,
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
  parameters: {
    totalExercises: 8,
    intensityLevel: 'ALTO',
    strengthRatio: 60,
    cardioRatio: 20,
    flexibilityRatio: 20,
    coveredMuscleGroupIds: [1, 2, 3, 4],
  },
  composition: [
    { idExercise: 1, executionOrder: 1, sets: 4, repetitions: 6, restSeconds: 120 },
    { idExercise: 2, executionOrder: 2, sets: 4, repetitions: 8, restSeconds: 120 },
  ],
  structure: {
    blocks: [
      { type: 'warmup', order: 1, durationMin: 8 },
      {
        type: 'circuit',
        order: 2,
        rounds: 3,
        restBetweenRoundsSec: 60,
        blocks: [
          { type: 'set', order: 1, exerciseId: 1, sets: 4, reps: 6, restSec: 120 },
          { type: 'set', order: 2, exerciseId: 2, sets: 4, reps: 8, restSec: 120 },
        ],
      },
    ],
  },
};

function renderView(
  overrides: Partial<{
    routine: Routine | null;
    loading: boolean;
    error: Error | null;
  }> = {},
) {
  return render(
    <RoutineDetailView
      routine={overrides.routine !== undefined ? overrides.routine : routine}
      loading={overrides.loading ?? false}
      error={overrides.error ?? null}
    />,
  );
}

describe('RoutineDetailView', () => {
  it('renders routine title and status', () => {
    renderView();
    expect(screen.getByText('Detalle de la rutina')).toBeInTheDocument();
    expect(screen.getByText('Pendiente de revisión')).toBeInTheDocument();
  });

  it('renders generation parameters', () => {
    renderView();
    expect(screen.getByText('Parámetros de generación')).toBeInTheDocument();
    expect(screen.getByText('Total de ejercicios')).toBeInTheDocument();
    expect(screen.getAllByText('8')[0]).toBeInTheDocument();
    expect(screen.getByText('Intensidad objetivo')).toBeInTheDocument();
    expect(screen.getByText('ALTO')).toBeInTheDocument();
  });

  it('renders exercise composition', () => {
    renderView();
    expect(screen.getByText('Composición de ejercicios')).toBeInTheDocument();
    expect(screen.getAllByText('4')[0]).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getAllByText('120')[0]).toBeInTheDocument();
  });

  it('renders JSONB structure blocks', () => {
    renderView();
    expect(screen.getByText('Estructura de bloques')).toBeInTheDocument();
    expect(screen.getByText(/Bloque 1/)).toBeInTheDocument();
    expect(screen.getByText(/warmup/)).toBeInTheDocument();
    expect(screen.getByText(/Bloque 2/)).toBeInTheDocument();
    expect(screen.getByText(/circuit/)).toBeInTheDocument();
  });

  it('shows loading state', () => {
    renderView({ loading: true });
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
  });

  it('shows error state', () => {
    renderView({ error: new Error('No se pudo cargar la rutina.') });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar la rutina.');
  });

  it('shows not found when routine is null', () => {
    renderView({ routine: null });
    expect(screen.getByText('La rutina solicitada no existe.')).toBeInTheDocument();
  });
});
