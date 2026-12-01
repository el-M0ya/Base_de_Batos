import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Exercise } from '../exercises/types';
import type { RoutineStructure } from './types';
import { RoutineStructureTree } from './RoutineStructureTree';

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
];

const structure: RoutineStructure = {
  blocks: [
    {
      blockType: 'WARM_UP',
      order: 2,
      durationSeconds: 90,
      notes: 'Preparación general',
      children: [
        {
          blockType: 'EXERCISE',
          order: 1,
          exerciseId: '1',
          durationSeconds: 30,
          notes: 'Controlar el movimiento',
          children: [],
        },
      ],
    },
    {
      blockType: 'CIRCUIT',
      order: 1,
      children: [
        {
          blockType: 'SET',
          order: 2,
          exerciseId: '1',
          sets: 3,
          repetitions: 8,
          restSeconds: 30,
          children: [
            {
              blockType: 'REST',
              order: 1,
              durationSeconds: 45,
              restSeconds: 15,
              notes: 'Descanso entre series',
              children: [],
            },
          ],
        },
        {
          blockType: 'SET',
          order: 1,
          exerciseId: '1',
          sets: 2,
          repetitions: 12,
          children: [],
        },
      ],
    },
  ],
};

describe('RoutineStructureTree', () => {
  it('renders every block type, sorts siblings by order, and preserves nesting', () => {
    render(<RoutineStructureTree structure={structure} exercises={exercises} />);

    const root = screen.getByRole('region', { name: 'Estructura de bloques' });
    expect(
      within(root)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['1. Circuito', '2. Calentamiento']);
    expect(within(root).getByRole('heading', { name: '1. Serie', level: 4 })).toBeInTheDocument();
    expect(within(root).getByText('Calentamiento')).toBeInTheDocument();
    expect(within(root).getByText('Circuito')).toBeInTheDocument();
    expect(
      within(root).getByRole('heading', { name: '1. Descanso', level: 5 }),
    ).toBeInTheDocument();
    expect(within(root).getAllByText('Press de banca').length).toBeGreaterThan(0);
    expect(within(root).getByText('3 series')).toBeInTheDocument();
    expect(within(root).getByText('8 repeticiones')).toBeInTheDocument();
    expect(within(root).getByText('45 s')).toBeInTheDocument();
    expect(within(root).getByText('Descanso entre series')).toBeInTheDocument();
  });

  it('renders optional block fields only when supplied and shows an empty structure', () => {
    const optionalStructure: RoutineStructure = {
      blocks: [{ blockType: 'CIRCUIT', order: 1, children: [] }],
    };
    const { rerender } = render(
      <RoutineStructureTree structure={optionalStructure} exercises={[]} />,
    );

    expect(screen.getByText('Circuito')).toBeInTheDocument();
    expect(screen.queryByText(/undefined|null/)).not.toBeInTheDocument();

    rerender(<RoutineStructureTree structure={{ blocks: [] }} exercises={[]} />);
    expect(screen.getByText('No hay bloques definidos en la estructura')).toBeInTheDocument();
  });
});
