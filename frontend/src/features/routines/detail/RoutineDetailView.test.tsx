import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Exercise } from '../../exercises/api/types';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Routine } from '../../../shared/types/routine';
import { RoutineDetailView } from './RoutineDetailView';

const routine: Routine = {
  id: 41,
  idWorkoutProgram: 12,
  idTrainerCreator: 7,
  creationDate: '2026-03-01',
  status: 'APPROVED',
  parameters: {
    totalExercises: 2,
    intensityLevel: 'HIGH',
    cardioRatio: 25.5,
    strengthRatio: 50,
    flexibilityRatio: 24.5,
    coveredMuscleGroupIds: [3, 4],
  },
  composition: [
    { idExercise: 2, executionOrder: 2, sets: 2, repetitions: 10, restSeconds: 60 },
    { idExercise: 1, executionOrder: 1, sets: 3, repetitions: 8, restSeconds: 45 },
    { idExercise: 98, executionOrder: 3, sets: 1, repetitions: 12, restSeconds: 30 },
  ],
  structure: { blocks: [] },
};

const exercises: Exercise[] = [
  {
    id: '1',
    name: 'Press de banca',
    exerciseType: 'strength',
    intensity: 'HIGH',
    muscleGroupId: '3',
    muscleGroupName: 'Pecho',
    trainerId: '7',
  },
  {
    id: '2',
    name: 'Sentadilla',
    exerciseType: 'strength',
    intensity: 'MEDIUM',
    muscleGroupId: '4',
    muscleGroupName: 'Piernas',
    trainerId: '7',
  },
];

const muscleGroups: MuscleGroup[] = [
  { id: '3', name: 'Pecho', description: '' },
  { id: '4', name: 'Piernas', description: '' },
];

function renderDetail(overrides: Partial<Parameters<typeof RoutineDetailView>[0]> = {}) {
  return render(
    <MemoryRouter>
      <RoutineDetailView
        routine={routine}
        exercises={exercises}
        muscleGroups={muscleGroups}
        state="ready"
        onRetry={vi.fn()}
        {...overrides}
      />
    </MemoryRouter>,
  );
}

describe('RoutineDetailView', () => {
  it('shows routine metadata and generation parameters using the available catalogs', () => {
    renderDetail();

    expect(screen.getByRole('heading', { name: 'Rutina #41' })).toBeInTheDocument();
    expect(screen.getByText('Programa #12')).toBeInTheDocument();
    expect(screen.getByText('Entrenador #7')).toBeInTheDocument();
    expect(screen.getByText('01/03/2026')).toBeInTheDocument();
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
    expect(screen.getByText('50.00%')).toBeInTheDocument();
    expect(screen.getByText('25.50%')).toBeInTheDocument();
    expect(screen.getByText('24.50%')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Parámetros de generación' })).getByText('2'),
    ).toBeInTheDocument();
    expect(screen.getByText('Alta')).toBeInTheDocument();
    expect(screen.getByText('Pecho')).toBeInTheDocument();
    expect(screen.getByText('Piernas')).toBeInTheDocument();
  });

  it('shows composition in execution order with catalog names and identifier fallback', () => {
    renderDetail();

    const table = screen.getByRole('table', { name: 'Composición de ejercicios' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(
      rows.map((row) =>
        within(row)
          .getAllByRole('cell')
          .map((cell) => cell.textContent),
      ),
    ).toEqual([
      ['1', 'Press de banca', '3', '8', '45 s'],
      ['2', 'Sentadilla', '2', '10', '60 s'],
      ['3', 'Ejercicio #98', '1', '12', '30 s'],
    ]);
  });

  it('uses identifiers when exercise or muscle-group names are unavailable', () => {
    renderDetail({ exercises: [], muscleGroups: [] });

    expect(screen.getByText('Ejercicio #1')).toBeInTheDocument();
    expect(screen.getByText('Grupo muscular #3')).toBeInTheDocument();
  });

  it('shows empty states for composition and nested structure', () => {
    renderDetail({
      routine: {
        ...routine,
        composition: [],
        structure: { blocks: [] },
      },
    });

    expect(screen.getByText('No hay ejercicios en la composición')).toBeInTheDocument();
    expect(screen.getByText('No hay bloques definidos en la estructura')).toBeInTheDocument();
  });

  it('shows shared loading and error states', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = renderDetail({
      state: 'loading',
      routine: undefined,
    });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutina');

    rerender(
      <MemoryRouter>
        <RoutineDetailView
          routine={undefined}
          exercises={[]}
          muscleGroups={[]}
          state="error"
          onRetry={onRetry}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar los datos');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
