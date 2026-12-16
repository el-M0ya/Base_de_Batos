import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UsageDistributionPanel } from './UsageDistributionPanel';
import type { ExerciseUsageComputed } from './exerciseUsageData';
import { computeExerciseUsage, DEFAULT_SORT } from './exerciseUsageData';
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

describe('UsageDistributionPanel', () => {
  it('renders intensity section with SegmentedBar and three tiles (feminine forms)', () => {
    render(<UsageDistributionPanel computed={makeComputed()} />);

    expect(screen.getByText('Distribución por intensidad')).toBeInTheDocument();
    // Tiles use feminine forms: Alta, Media, Baja (tileLabel class)
    const tileLabels = screen.getAllByText(/^(Alta|Media|Baja)$/, { selector: 'span.tileLabel' });
    expect(tileLabels.length).toBe(3);
    // Tile percentages (from sample data: HIGH=61%, MEDIUM=26%, LOW=13%)
    // The % is in a separate text node, so check for the number
    expect(screen.getByText('61')).toBeInTheDocument(); // tile percent for HIGH
    expect(screen.getByText('26')).toBeInTheDocument(); // tile percent for MEDIUM
    expect(screen.getByText('13')).toBeInTheDocument(); // tile percent for LOW
    expect(screen.getByText('270 usos')).toBeInTheDocument(); // tile count for HIGH total
  });

  it('renders muscle group section with bars sorted by count', () => {
    render(<UsageDistributionPanel computed={makeComputed()} />);

    expect(screen.getByText('Por grupo muscular')).toBeInTheDocument();

    // Groups should be ordered by count descending: Pecho (142), Piernas (128), Espalda (115), Brazos (60)
    // mgValue elements contain "% · N usos"
    const mgValues = screen.getAllByText(/% · \d+ usos$/);
    expect(mgValues.length).toBe(4);
    expect(mgValues[0]).toHaveTextContent('32% · 142 usos'); // Pecho
    expect(mgValues[1]).toHaveTextContent('29% · 128 usos'); // Piernas
  });

  it('forwards ref to root element for PDF capture', () => {
    const ref = { current: null } as React.RefObject<HTMLDivElement | null>;
    const mockFn = vi.fn();
    const refProxy = new Proxy(ref, {
      set(target, prop, value) {
        if (prop === 'current') {
          mockFn(value);
        }
        return Reflect.set(target, prop, value);
      },
    });
    render(<UsageDistributionPanel computed={makeComputed()} chartRef={refProxy} />);

    const panel = screen.getByRole('region', { name: /Distribución de ejercicios/ });
    expect(mockFn).toHaveBeenCalledWith(panel);
  });

  it('shows intensity percentages from computed data in SegmentedBar legend', () => {
    const computed = makeComputed();
    render(<UsageDistributionPanel computed={computed} />);

    // SegmentedBar legend shows the labels and values we passed (itemLabel class)
    // The value in legend is the raw percentage number (61), not "61%"
    const altaLegend = screen.getByText('Alta', { selector: 'span.itemLabel' }).closest('li');
    expect(altaLegend).toHaveTextContent('61');
  });

  it('handles empty computed data gracefully', () => {
    const emptyComputed = computeExerciseUsage([], 'all', DEFAULT_SORT);
    render(<UsageDistributionPanel computed={emptyComputed} />);

    expect(screen.getByText('Distribución por intensidad')).toBeInTheDocument();
    expect(screen.getByText('Por grupo muscular')).toBeInTheDocument();
    // All percentages should be 0 (multiple elements, use getAllByText)
    expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('0 usos').length).toBeGreaterThan(0);
  });
});
