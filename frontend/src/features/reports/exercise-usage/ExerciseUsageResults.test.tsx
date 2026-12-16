import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExerciseUsageResults } from './ExerciseUsageResults';
import {
  computeExerciseUsage,
  DEFAULT_SORT,
  type ExerciseUsageComputed,
} from './exerciseUsageData';
import type { Rep02Result } from '../api/types';

function makeRow(overrides: Partial<Rep02Result> = {}): Rep02Result {
  return {
    idExercise: 1,
    exerciseName: 'Test',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 10,
    ...overrides,
  };
}

const sampleRows: Rep02Result[] = [
  makeRow({
    idExercise: 1,
    exerciseName: 'Press de banca',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 142,
  }),
  makeRow({
    idExercise: 2,
    exerciseName: 'Sentadilla',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 128,
  }),
  makeRow({
    idExercise: 3,
    exerciseName: 'Dominadas',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 3,
    muscleGroupName: 'Espalda',
    usageCount: 115,
  }),
  makeRow({
    idExercise: 4,
    exerciseName: 'Curl',
    routineIntensity: 'LOW',
    idMuscleGroup: 4,
    muscleGroupName: 'Brazos',
    usageCount: 60,
  }),
];

function makeComputed(): ExerciseUsageComputed {
  return computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);
}

const defaultProps = {
  computed: makeComputed(),
  sort: DEFAULT_SORT,
  onSortChange: vi.fn(),
  chartRef: { current: null } as React.RefObject<HTMLDivElement | null>,
  expanded: false,
  onToggleExpand: vi.fn(),
};

describe('ExerciseUsageResults', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders ranking section with title and results count', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    expect(screen.getByText('Ranking de uso')).toBeInTheDocument();
    expect(screen.getByText('4 resultados')).toBeInTheDocument();
  });

  it('renders top 10 items by default (all 4 in this case)', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    // Should render all 4 items since there are only 4
    expect(screen.getByText('Press de banca')).toBeInTheDocument();
    expect(screen.getByText('Sentadilla')).toBeInTheDocument();
    expect(screen.getByText('Dominadas')).toBeInTheDocument();
    expect(screen.getByText('Curl')).toBeInTheDocument();
  });

  it('shows sort select with correct options', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    const select = screen.getByLabelText('Ordenar por');
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue('usageCount'); // default sort
  });

  it('calls onSortChange when sort field changes', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    const select = screen.getByLabelText('Ordenar por');
    fireEvent.change(select, { target: { value: 'exerciseName' } });

    expect(defaultProps.onSortChange).toHaveBeenCalledWith({
      accessor: 'exerciseName',
      direction: 'desc',
    });
  });

  it('calls onSortChange when direction button clicked', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    const directionButton = screen.getByLabelText('Ordenar ascendente');
    fireEvent.click(directionButton);

    expect(defaultProps.onSortChange).toHaveBeenCalledWith({
      accessor: 'usageCount',
      direction: 'asc',
    });
  });

  it('shows "Ver los N resultados" button when more than 10 items', () => {
    // Create 12 items
    const manyRows: Rep02Result[] = Array.from({ length: 12 }, (_, i) =>
      makeRow({ idExercise: i + 1, exerciseName: `Ejercicio ${i + 1}`, usageCount: 100 - i }),
    );
    const computed = computeExerciseUsage(manyRows, 'all', DEFAULT_SORT);

    render(<ExerciseUsageResults {...defaultProps} computed={computed} />);

    expect(screen.getByRole('button', { name: /Ver los 12 resultados/ })).toBeInTheDocument();
  });

  it('does not show expand button when 10 or fewer items', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    expect(screen.queryByRole('button', { name: /Ver los/ })).not.toBeInTheDocument();
  });

  it('calls onToggleExpand when view all button clicked', () => {
    const manyRows: Rep02Result[] = Array.from({ length: 12 }, (_, i) =>
      makeRow({ idExercise: i + 1, exerciseName: `Ejercicio ${i + 1}`, usageCount: 100 - i }),
    );
    const computed = computeExerciseUsage(manyRows, 'all', DEFAULT_SORT);

    render(<ExerciseUsageResults {...defaultProps} computed={computed} />);

    const button = screen.getByRole('button', { name: /Ver los 12 resultados/ });
    fireEvent.click(button);

    expect(defaultProps.onToggleExpand).toHaveBeenCalledTimes(1);
  });

  it('renders distribution panel', () => {
    render(<ExerciseUsageResults {...defaultProps} />);

    // Distribution panel renders twice (desktop + mobile), check at least one
    expect(screen.getAllByText('Distribución por intensidad').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Por grupo muscular').length).toBeGreaterThanOrEqual(1);
  });

  it('forwards chartRef to distribution panel', () => {
    const chartRef = { current: null } as React.RefObject<HTMLDivElement | null>;
    const mockFn = vi.fn();
    const chartRefProxy = new Proxy(chartRef, {
      set(target, prop, value) {
        if (prop === 'current') {
          mockFn(value);
        }
        return Reflect.set(target, prop, value);
      },
    });
    render(<ExerciseUsageResults {...defaultProps} chartRef={chartRefProxy} />);

    const panel = screen.getByRole('region', { name: /Distribución de ejercicios/ });
    expect(mockFn).toHaveBeenCalledWith(panel);
  });
});
