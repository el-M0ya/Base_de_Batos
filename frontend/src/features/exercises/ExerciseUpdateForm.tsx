import { useState, type FormEvent } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { TextArea } from '../../shared/components/forms/TextArea';
import { TextField } from '../../shared/components/forms/TextField';
import { messages } from '../../shared/i18n/messages';
import { exerciseErrorMessage } from './api/exerciseErrorMessage';
import type { Exercise, ExerciseUpdateInput } from '../../shared/types/exercise';
import {
  EXERCISE_NAME_MAX_LENGTH,
  hasErrors,
  validateUpdateExercise,
  type ExerciseFormErrors,
  type ExerciseUpdateValues,
} from './exerciseFormRules';
import styles from './ExerciseForm.module.css';

const t = messages.exercises;
const common = messages.common;

/** Props for the exercise name/description update form. */
export interface ExerciseUpdateFormProps {
  /** Exercise whose name and description are being edited. */
  exercise: Exercise;
  /** Closes the form without saving. */
  onCancel: () => void;
  /** Persists the new name and description. */
  onSubmit: (input: ExerciseUpdateInput) => Promise<void>;
  /** Disables the form while the update is pending. */
  isSubmitting: boolean;
  /** Error thrown by the update operation, if any. */
  backendError?: unknown;
}

/**
 * Form for changing an exercise's name and optional description.
 *
 * @remarks
 * Classification (type and muscle group) is preserved; only the creating
 * trainer may submit, enforced by the backend.
 */
export function ExerciseUpdateForm({
  exercise,
  onCancel,
  onSubmit,
  isSubmitting,
  backendError,
}: ExerciseUpdateFormProps) {
  const [values, setValues] = useState<ExerciseUpdateValues>({
    name: exercise.name,
    description: exercise.description ?? '',
  });
  const [errors, setErrors] = useState<ExerciseFormErrors>({});

  function setField(field: keyof ExerciseUpdateValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateUpdateExercise(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    await onSubmit(values);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {backendError !== null && backendError !== undefined && (
        <Alert>{exerciseErrorMessage(backendError, 'update')}</Alert>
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

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {common.saveChanges}
        </Button>
      </div>
    </form>
  );
}
