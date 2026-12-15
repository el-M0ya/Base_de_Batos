import { useState, type FormEvent } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { TextArea } from '../../shared/components/forms/TextArea';
import { TextField } from '../../shared/components/forms/TextField';
import { messages } from '../../shared/i18n/messages';
import { exerciseErrorMessage } from './api/exerciseErrorMessage';
import type { Exercise, ExerciseClassificationInput } from '../../shared/types/exercise';
import { ExerciseClassificationFields } from './ExerciseClassificationFields';
import { hasErrors, validateClassification, type ExerciseFormErrors } from './exerciseFormRules';
import styles from './ExerciseForm.module.css';

const t = messages.exercises;
const common = messages.common;

/** Props for the exercise classification form. */
export interface ExerciseFormProps {
  /** Exercise whose classification is being edited. */
  exercise: Exercise;
  /** Closes the form without saving. */
  onCancel: () => void;
  /** Persists the selected classification. */
  onSubmit: (input: ExerciseClassificationInput) => Promise<void>;
  /** Disables the form while the update is pending. */
  isSubmitting: boolean;
  /** Error thrown by the update operation, if any. */
  backendError?: unknown;
}

/**
 * Form for changing an exercise's muscle group, type and intensity.
 *
 * @remarks
 * The exercise identity fields are read-only. Selected values are validated
 * before the parent mutation is called.
 */
export function ExerciseForm({
  exercise,
  onCancel,
  onSubmit,
  isSubmitting,
  backendError,
}: ExerciseFormProps) {
  const [classification, setClassification] = useState<ExerciseClassificationInput>({
    muscleGroupId: exercise.muscleGroupId,
    exerciseType: exercise.exerciseType,
    intensity: exercise.intensity,
  });
  const [errors, setErrors] = useState<ExerciseFormErrors>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateClassification(classification);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    await onSubmit(classification);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {backendError !== null && backendError !== undefined && (
        <Alert>{exerciseErrorMessage(backendError, 'reclassify')}</Alert>
      )}

      <TextField label={t.form.nameLabel} value={exercise.name} readOnly />

      <TextArea
        label={t.form.descriptionLabel}
        value={exercise.description ?? ''}
        readOnly
        rows={3}
      />

      <ExerciseClassificationFields
        value={classification}
        onChange={(field, value) =>
          setClassification((current) => ({ ...current, [field]: value }))
        }
        errors={errors}
        disabled={isSubmitting}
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
