import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { ApiError } from '../../shared/api/apiError';
import { ExerciseCreateForm } from './ExerciseCreateForm';

const mocks = vi.hoisted(() => ({
  useExerciseCatalogs: vi.fn(),
}));

vi.mock('../../shared/hooks/useExercises', () => ({
  useExerciseCatalogs: mocks.useExerciseCatalogs,
}));

const catalogs = {
  muscleGroups: [
    { id: '1', name: 'Pecho', description: '' },
    { id: '3', name: 'Piernas', description: '' },
  ],
  exerciseTypes: ['fuerza', 'cardio'],
  intensityLevels: ['bajo', 'medio', 'alto'],
};

function renderForm(overrides: Partial<ComponentProps<typeof ExerciseCreateForm>> = {}) {
  mocks.useExerciseCatalogs.mockReturnValue({ data: catalogs, isLoading: false, error: null });
  const props = {
    onCancel: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue(undefined),
    isSubmitting: false,
    backendError: null,
    ...overrides,
  };
  return { user: userEvent.setup(), props, ...render(<ExerciseCreateForm {...props} />) };
}

describe('ExerciseCreateForm', () => {
  it('starts empty with the description marked as optional', () => {
    renderForm();

    expect(screen.getByLabelText('Nombre')).toHaveValue('');
    expect(screen.getByLabelText('Grupo muscular')).toHaveValue('');
    expect(screen.getByText('Opcional. Explica cómo se realiza.')).toBeInTheDocument();
  });

  it('shows every missing field and does not submit', async () => {
    const { user, props } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Registrar ejercicio' }));

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El grupo muscular es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El tipo de ejercicio es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La intensidad es obligatoria.')).toBeInTheDocument();
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('submits the trimmed values', async () => {
    const { user, props } = renderForm();

    await user.type(screen.getByLabelText('Nombre'), '  Sentadilla ');
    await user.type(screen.getByLabelText('Descripción'), 'Con barra.');
    await user.selectOptions(screen.getByLabelText('Grupo muscular'), '3');
    await user.selectOptions(screen.getByLabelText('Tipo de ejercicio'), 'fuerza');
    await user.selectOptions(screen.getByLabelText('Intensidad'), 'alto');
    await user.click(screen.getByRole('button', { name: 'Registrar ejercicio' }));

    expect(props.onSubmit).toHaveBeenCalledWith({
      name: 'Sentadilla',
      description: 'Con barra.',
      muscleGroupId: '3',
      exerciseType: 'fuerza',
      intensity: 'alto',
    });
  });

  it('shows a duplicate error naming the existing exercise', () => {
    renderForm({
      backendError: new ApiError(409, 'duplicate', 'EXERCISE_DUPLICATE', {
        existing: { name: 'Press de banca' },
      }),
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Ya existe «Press de banca»');
  });

  it('cancels without submitting', async () => {
    const { user, props } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(props.onCancel).toHaveBeenCalled();
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
});
