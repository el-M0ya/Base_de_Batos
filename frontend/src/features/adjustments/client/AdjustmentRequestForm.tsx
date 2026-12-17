import { useState, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField, type SelectOption } from '../../../shared/components/forms/SelectField';
import { TextArea } from '../../../shared/components/forms/TextArea';
import { messages } from '../../../shared/i18n/messages';
import { adjustmentErrorMessage } from '../api/adjustmentErrorMessage';
import type {
  AdjustmentOption,
  AdjustmentRequestInput,
  AdjustmentRequestOptions,
} from '../api/types';
import styles from '../components/AdjustmentForm.module.css';

const t = messages.adjustments.requestForm;

/** Props of the adjustment request form. */
export interface AdjustmentRequestFormProps {
  /** Assigned routines and selectable trainers. */
  options: AdjustmentRequestOptions;
  /** Routines that already have an open request (R12). */
  openRoutineIds: ReadonlySet<string>;
  /** Called with the validated values; a rejection is shown in the form. */
  onSubmit: (input: AdjustmentRequestInput) => Promise<void>;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** Disables the controls while the request is being sent. */
  isSubmitting?: boolean;
}

/** Field errors of the form. */
interface FormErrors {
  routineId?: string;
  trainerId?: string;
  reason?: string;
}

/** Converts API options into `SelectField` options. */
function toSelectOptions(options: readonly AdjustmentOption[]): SelectOption[] {
  return options.map((option) => ({ value: option.id, label: option.name }));
}

/**
 * Form in which a client asks to adjust an assigned routine (RF-32, RF-33).
 *
 * @remarks
 * Rule R12 is checked as soon as a routine is selected, so the client learns
 * about an open request before writing the reason. The server still checks
 * it: a 409 from the API is shown in the alert above the fields.
 *
 * @param props - Form properties.
 */
export function AdjustmentRequestForm({
  options,
  openRoutineIds,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: AdjustmentRequestFormProps) {
  const [routineId, setRoutineId] = useState('');
  const [trainerId, setTrainerId] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string>();

  const routineHasOpenRequest = openRoutineIds.has(routineId);

  /** Validates the fields and sends the request to the parent. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (routineId === '') nextErrors.routineId = t.routineRequired;
    if (trainerId === '') nextErrors.trainerId = t.trainerRequired;
    if (reason.trim() === '') nextErrors.reason = t.reasonRequired;
    if (Object.keys(nextErrors).length > 0 || routineHasOpenRequest) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setServerError(undefined);
    try {
      await onSubmit({ routineId, trainerId, reason: reason.trim() });
    } catch (error) {
      setServerError(adjustmentErrorMessage(error, 'create'));
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}
      <SelectField
        label={t.routineLabel}
        placeholder={t.routinePlaceholder}
        options={toSelectOptions(options.routines)}
        value={routineId}
        onChange={(event) => {
          setRoutineId(event.target.value);
          setTrainerId('');
        }}
        error={routineHasOpenRequest ? t.routineHasOpenRequest : errors.routineId}
        required
        autoFocus
        disabled={isSubmitting}
      />
      <SelectField
        label={t.trainerLabel}
        placeholder={t.trainerPlaceholder}
        options={toSelectOptions(
          options.trainers.filter((t) => !t.routineIds || t.routineIds.includes(routineId)),
        )}
        value={trainerId}
        onChange={(event) => setTrainerId(event.target.value)}
        error={errors.trainerId}
        hint={t.trainerHint}
        required
        disabled={isSubmitting}
      />
      <TextArea
        label={t.reasonLabel}
        placeholder={t.reasonPlaceholder}
        value={reason}
        maxLength={1000}
        onChange={(event) => setReason(event.target.value)}
        error={errors.reason}
        required
        disabled={isSubmitting}
      />
      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {messages.common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting} disabled={routineHasOpenRequest}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
