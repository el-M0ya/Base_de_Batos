import type { FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '../../shared/components/forms/Button';
import { SelectField } from '../../shared/components/forms/SelectField';
import { TextField } from '../../shared/components/forms/TextField';
import { messages } from '../../shared/i18n/messages';
import type { AuthorizedRoutineProgram } from '../../shared/types/routine';
import type { ProgramMuscleGroup } from './api/types';
import { IntensityToggle } from './components/IntensityToggle';
import { MuscleGroupTags } from './components/MuscleGroupTags';
import { ProportionSliders } from './components/ProportionSliders';
import {
  DEFAULT_PROPORTIONS,
  MAX_ROUTINE_NAME_LENGTH,
  TOTAL_EXERCISES,
  proportionTotal,
  type GenerationFormErrors,
  type GenerationFormValues,
} from './generationForm';
import styles from './RoutineGenerationForm.module.css';

const t = messages.routineGeneration.form;

/** Props of the generation form. */
export interface RoutineGenerationFormProps {
  /** Programs the trainer can pick. */
  programs: readonly AuthorizedRoutineProgram[];
  /** `false` when the list may include validate-only programs; shows a hint. */
  programsVerified: boolean;
  /** Current values; the container owns them. */
  values: GenerationFormValues;
  /** Field errors from the last submit attempt. */
  errors: GenerationFormErrors;
  /** Muscle groups of the selected program; `undefined` until loaded. */
  muscleGroups: readonly ProgramMuscleGroup[] | undefined;
  /** Whether the muscle groups are being loaded. */
  muscleGroupsLoading: boolean;
  /** Whether loading the muscle groups failed. */
  muscleGroupsError: boolean;
  /** Whether a routine is being generated; locks the form. */
  isGenerating: boolean;
  /** Called with the full new values on every change. */
  onChange: (values: GenerationFormValues) => void;
  /** Called when the trainer asks to generate; the container validates and sends. */
  onSubmit: () => void;
}

/**
 * Generation parameters: name, program, intensity, exercise count and split (RF-20, RF-21).
 *
 * @remarks
 * Presentational only: the container holds the values, so they survive while
 * the result card replaces the form ("Generar otra" brings them back). The
 * submit button stays disabled while the split does not reach 100 % or the
 * program is known to cover no muscle group, because the backend would
 * refuse both; the other checks run on submit and show next to their field.
 *
 * @param props - Form properties.
 */
export function RoutineGenerationForm({
  programs,
  programsVerified,
  values,
  errors,
  muscleGroups,
  muscleGroupsLoading,
  muscleGroupsError,
  isGenerating,
  onChange,
  onSubmit,
}: RoutineGenerationFormProps) {
  const hasProgram = values.programId !== '';
  const programWithoutGroups = hasProgram && muscleGroups?.length === 0;
  const canSubmit = proportionTotal(values.proportions) === 100 && !programWithoutGroups;

  /** Sends the changed fields up merged with the rest. */
  function update(patch: Partial<GenerationFormValues>) {
    onChange({ ...values, ...patch });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label={t.name}
        placeholder={t.namePlaceholder}
        value={values.name}
        onChange={(event) => update({ name: event.target.value })}
        maxLength={MAX_ROUTINE_NAME_LENGTH}
        error={errors.name}
        hint={t.nameHint}
        disabled={isGenerating}
      />

      <div className={styles.program}>
        <SelectField
          label={t.program}
          placeholder={t.programPlaceholder}
          options={programs.map((program) => ({ value: String(program.id), label: program.name }))}
          value={values.programId}
          onChange={(event) => update({ programId: event.target.value })}
          error={errors.programId}
          hint={programsVerified ? undefined : t.programUnverifiedHint}
          disabled={isGenerating}
        />
        {hasProgram && (
          <MuscleGroupTags
            groups={muscleGroups}
            isLoading={muscleGroupsLoading}
            isError={muscleGroupsError}
          />
        )}
      </div>

      <div className={styles.row}>
        <IntensityToggle
          value={values.targetIntensity}
          onChange={(targetIntensity) => update({ targetIntensity })}
          disabled={isGenerating}
        />
        <TextField
          label={t.totalExercises}
          type="number"
          inputMode="numeric"
          min={TOTAL_EXERCISES.min}
          max={TOTAL_EXERCISES.max}
          step={1}
          value={values.totalExercises}
          onChange={(event) => update({ totalExercises: event.target.value })}
          error={errors.totalExercises}
          hint={t.totalExercisesHint(TOTAL_EXERCISES.min, TOTAL_EXERCISES.max)}
          disabled={isGenerating}
        />
      </div>

      <ProportionSliders
        proportions={values.proportions}
        onChange={(type, percentage) =>
          update({ proportions: { ...values.proportions, [type]: percentage } })
        }
        onReset={() => update({ proportions: { ...DEFAULT_PROPORTIONS } })}
        disabled={isGenerating}
      />

      <div className={styles.actions}>
        <Button
          type="submit"
          isLoading={isGenerating}
          disabled={!canSubmit}
          icon={<Sparkles size={18} />}
        >
          {isGenerating ? t.submitting : t.submit}
        </Button>
      </div>
    </form>
  );
}
