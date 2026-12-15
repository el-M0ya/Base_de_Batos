import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { messages } from '../../shared/i18n/messages';
import { fireEvent, renderWithProviders, screen } from '../../test/test-utils';
import type { ProgramMuscleGroup } from './api/types';
import {
  initialGenerationFormValues,
  type GenerationFormErrors,
  type GenerationFormValues,
} from './generationForm';
import { RoutineGenerationForm } from './RoutineGenerationForm';

const t = messages.routineGeneration.form;

const programs = [
  { id: 1, name: 'Fuerza' },
  { id: 3, name: 'Acondicionamiento general' },
];

/** Props the tests vary; the rest have defaults. */
interface HarnessProps {
  initialValues?: GenerationFormValues;
  errors?: GenerationFormErrors;
  muscleGroups?: ProgramMuscleGroup[] | undefined;
  programsVerified?: boolean;
  isGenerating?: boolean;
  onSubmit?: () => void;
}

/** Holds the values like the container will, so the controlled form can be used. */
function Harness({
  initialValues = initialGenerationFormValues(),
  errors = {},
  muscleGroups = [{ id: 1, name: 'Pecho' }],
  programsVerified = true,
  isGenerating = false,
  onSubmit = vi.fn(),
}: HarnessProps) {
  const [values, setValues] = useState(initialValues);
  return (
    <RoutineGenerationForm
      programs={programs}
      programsVerified={programsVerified}
      values={values}
      errors={errors}
      muscleGroups={muscleGroups}
      muscleGroupsLoading={false}
      muscleGroupsError={false}
      isGenerating={isGenerating}
      onChange={setValues}
      onSubmit={onSubmit}
    />
  );
}

/** Values with the first program already chosen. */
const withProgram: GenerationFormValues = { ...initialGenerationFormValues(), programId: '1' };

describe('RoutineGenerationForm', () => {
  it('shows the muscle groups only once a program is chosen', async () => {
    const { user } = renderWithProviders(<Harness />);

    expect(screen.queryByRole('region', { name: t.muscleGroups })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: t.program }), 'Fuerza');

    expect(screen.getByRole('region', { name: t.muscleGroups })).toHaveTextContent('Pecho');
  });

  it('warns when the program list may include validate-only programs', () => {
    const { rerender } = renderWithProviders(<Harness programsVerified={false} />);
    expect(screen.getByText(t.programUnverifiedHint)).toBeInTheDocument();

    rerender(<Harness programsVerified />);
    expect(screen.queryByText(t.programUnverifiedHint)).not.toBeInTheDocument();
  });

  it('blocks generation until the split adds up to 100 %', async () => {
    const { user } = renderWithProviders(<Harness initialValues={withProgram} />);
    const submit = screen.getByRole('button', { name: t.submit });
    expect(submit).toBeEnabled();

    fireEvent.change(screen.getByRole('slider', { name: 'Cardio' }), { target: { value: '40' } });
    expect(submit).toBeDisabled();
    expect(screen.getByText('Total: 110 % · debe sumar 100 %')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: t.reset }));
    expect(submit).toBeEnabled();
    expect(screen.getByRole('slider', { name: 'Cardio' })).toHaveValue('30');
  });

  it('blocks generation for a program without muscle groups', () => {
    renderWithProviders(<Harness initialValues={withProgram} muscleGroups={[]} />);

    expect(screen.getByText(t.noMuscleGroups)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.submit })).toBeDisabled();
  });

  it('asks the container to generate and shows its field errors', async () => {
    const onSubmit = vi.fn();
    const { user } = renderWithProviders(
      <Harness
        onSubmit={onSubmit}
        errors={{
          name: 'Escribe un nombre.',
          programId: 'Elige un programa.',
          totalExercises: 'Número no válido.',
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: t.submit }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(screen.getByText('Escribe un nombre.')).toBeInTheDocument();
    expect(screen.getByText('Elige un programa.')).toBeInTheDocument();
    expect(screen.getByText('Número no válido.')).toBeInTheDocument();
  });

  it('locks the form while generating', () => {
    renderWithProviders(<Harness initialValues={withProgram} isGenerating />);

    expect(screen.getByRole('button', { name: t.submitting })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: t.name })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: t.program })).toBeDisabled();
    expect(screen.getByRole('spinbutton', { name: t.totalExercises })).toBeDisabled();
    expect(screen.getByRole('slider', { name: 'Fuerza' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Media' })).toBeDisabled();
  });
});
