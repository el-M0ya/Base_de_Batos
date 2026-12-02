import { useState, type FormEvent } from 'react';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { SelectField } from '../../shared/components/SelectField';
import { TextArea } from '../../shared/components/TextArea';
import { messages } from '../../shared/i18n/messages';
import { adjustmentErrorMessage } from './adjustmentErrorMessage';
import type { AdjustmentOption, AdjustmentResolutionInput } from './types';
import styles from './AdjustmentForm.module.css';

const t = messages.adjustments.resolutionForm;

/** Props of the resolution form. */
export interface AdjustmentResolutionFormProps {
  /** Routines the request can be resolved with. */
  resultingRoutines: readonly AdjustmentOption[];
  /** Called with the validated values; a rejection is shown in the form. */
  onSubmit: (input: AdjustmentResolutionInput) => Promise<void>;
  /** Called when the trainer cancels. */
  onCancel: () => void;
  /** Disables the controls while the result is being saved. */
  isSubmitting?: boolean;
}

/** Field errors of the form. */
interface FormErrors {
  description?: string;
  resultingRoutineId?: string;
}

/**
 * Form in which the selected trainer records the adjustment (RF-34).
 *
 * @remarks
 * Both fields are required: `adjustment_result` stores a non-null
 * description and resulting routine. If another trainer tries to resolve the
 * request, the API answers 403 and the alert explains it.
 *
 * @param props - Form properties.
 */
export function AdjustmentResolutionForm({
  resultingRoutines,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: AdjustmentResolutionFormProps) {
  const [description, setDescription] = useState('');
  const [resultingRoutineId, setResultingRoutineId] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string>();

  /** Validates the fields and sends the resolution to the parent. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (description.trim() === '') nextErrors.description = t.descriptionRequired;
    if (resultingRoutineId === '') nextErrors.resultingRoutineId = t.resultingRoutineRequired;
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setServerError(undefined);
    try {
      await onSubmit({ description: description.trim(), resultingRoutineId });
    } catch (error) {
      setServerError(adjustmentErrorMessage(error, 'resolve'));
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}
      <TextArea
        label={t.descriptionLabel}
        placeholder={t.descriptionPlaceholder}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={errors.description}
        required
        autoFocus
        disabled={isSubmitting}
      />
      <SelectField
        label={t.resultingRoutineLabel}
        placeholder={t.resultingRoutinePlaceholder}
        options={resultingRoutines.map((routine) => ({ value: routine.id, label: routine.name }))}
        value={resultingRoutineId}
        onChange={(event) => setResultingRoutineId(event.target.value)}
        error={errors.resultingRoutineId}
        required
        disabled={isSubmitting}
      />
      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {messages.common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
