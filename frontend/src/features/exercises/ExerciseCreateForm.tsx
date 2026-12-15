import { useState, type FormEvent } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { TextArea } from '../../shared/components/forms/TextArea';
import { TextField } from '../../shared/components/forms/TextField';
import { messages } from '../../shared/i18n/messages';
import { exerciseErrorMessage } from './api/exerciseErrorMessage';
import type { ExerciseCreateInput } from '../../shared/types/exercise';
import { ExerciseClassificationFields } from './ExerciseClassificationFields';
import {
  EXERCISE_NAME_MAX_LENGTH,
  hasErrors,
  toCreateInput,
  validateNewExercise,
  type ExerciseFormErrors,
  type NewExerciseValues,
} from './exerciseFormRules';
import styles from './ExerciseForm.module.css';

const t = messages.exercises;
const common = messages.common;

const EMPTY_VALUES: NewExerciseValues = {
  name: '',
  description: '',
  muscleGroupId: '',
  exerciseType: '',
  intensity: '',
};

/** Props of the "Nuevo ejercicio" form. */
export interface ExerciseCreateFormProps {
  /** Closes the form without saving. */
  onCancel: () => void;
  /** Registers the exercise. */
  onSubmit: (input: ExerciseCreateInput) => Promise<void>;
  /** Disables the form while the registration is pending. */
  isSubmitting: boolean;
  /** Error thrown by the create operation, if any. */
  backendError?: unknown;
}

/**
 * Form for registering an exercise (RF-11, RF-12): name, optional
 * description, muscle group, type and intensity.
 *
 * @remarks
 * The registration date is set by the backend (today) and the creator is the
 * signed-in trainer. Duplicates (same name in the same muscle group, RF-14)
 * are decided by the server; its error names the exercise that already exists.
 */
export function ExerciseCreateForm({
  onCancel,
  onSubmit,
  isSubmitting,
  backendError,
}: ExerciseCreateFormProps) {
  const [values, setValues] = useState<NewExerciseValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ExerciseFormErrors>({});

  function setField(field: keyof NewExerciseValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateNewExercise(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    await onSubmit(toCreateInput(values));
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {backendError !== null && backendError !== undefined && (
        <Alert>{exerciseErrorMessage(backendError, 'create')}</Alert>
      )}

      <TextField
        label={t.form.nameLabel}
        value={values.name}
        onChange={(event) => setField('name', event.target.value)}
        error={errors.name}
        maxLength={EXERCISE_NAME_MAX_LENGTH}
        disabled={isSubmitting}
      />

      <TextArea
        label={t.form.descriptionLabel}
        value={values.description}
        onChange={(event) => setField('description', event.target.value)}
        hint={t.createForm.descriptionHint}
        disabled={isSubmitting}
        rows={3}
      />

      <ExerciseClassificationFields
        value={values}
        onChange={setField}
        errors={errors}
        disabled={isSubmitting}
      />

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {t.createForm.submit}
        </Button>
      </div>
    </form>
  );
}
