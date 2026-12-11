import { useState, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { TextField } from '../../../shared/components/forms/TextField';
import { messages } from '../../../shared/i18n/messages';
import { isIsoDate, todayIsoDate } from '../../../shared/utils/isoDate';
import { programAccessErrorMessage } from '../api/programAccessErrorMessage';
import type { EnrollmentInput, PersonOption, ProgramOption } from '../api/types';
import styles from '../components/ProgramAccessForm.module.css';

const t = messages.programAccess.enrollments.form;

/** Props of the enrollment form. */
export interface EnrollmentFormProps {
  /** Client being enrolled. */
  client: PersonOption;
  /** Programs the client can still join. */
  programs: readonly ProgramOption[];
  /** Called with the validated values; a rejection is shown in the form. */
  onSubmit: (input: EnrollmentInput) => Promise<void>;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** Disables the controls while the request is being sent. */
  isSubmitting?: boolean;
}

/** Field errors of the form. */
interface FormErrors {
  programId?: string;
  enrollmentDate?: string;
}

/**
 * Form to enroll the selected client in a program (RF-17).
 *
 * @remarks
 * The client comes from the screen's picker, so it is shown as read-only
 * text. The program list only holds programs the client is not in yet; the
 * server still rejects duplicates and unknown references, and those errors
 * appear in the alert above the fields.
 *
 * @param props - Form properties.
 */
export function EnrollmentForm({
  client,
  programs,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: EnrollmentFormProps) {
  const [programId, setProgramId] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState(todayIsoDate());
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string>();

  /** Validates the fields and sends the enrollment to the parent. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (programId === '') nextErrors.programId = t.programRequired;
    if (!isIsoDate(enrollmentDate)) nextErrors.enrollmentDate = t.dateRequired;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setServerError(undefined);
    try {
      await onSubmit({ clientId: client.id, programId, enrollmentDate });
    } catch (error) {
      setServerError(programAccessErrorMessage(error, 'createEnrollment'));
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}
      <dl className={styles.locked}>
        <div>
          <dt>{t.clientLabel}</dt>
          <dd>{client.name}</dd>
        </div>
      </dl>
      <SelectField
        label={t.programLabel}
        placeholder={t.programPlaceholder}
        options={programs.map((program) => ({ value: program.id, label: program.name }))}
        value={programId}
        onChange={(event) => setProgramId(event.target.value)}
        error={errors.programId}
        required
        autoFocus
        disabled={isSubmitting}
      />
      <TextField
        type="date"
        label={t.dateLabel}
        value={enrollmentDate}
        onChange={(event) => setEnrollmentDate(event.target.value)}
        error={errors.enrollmentDate}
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
