import { useState, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { TextField } from '../../../shared/components/forms/TextField';
import { messages } from '../../../shared/i18n/messages';
import type { PersonOption } from '../../../shared/types/users';
import { routineAssignmentErrorMessage } from '../api/routineAssignmentErrorMessage';
import type { AssignableRoutine, AssignmentInput, ProgramOption } from '../api/types';
import {
  enrollmentCheck,
  initialAssignmentValues,
  routineOptionLabel,
  routinesOfProgram,
  toAssignmentInput,
  validateAssignment,
  type AssignmentFormErrors,
  type AssignmentFormValues,
} from './assignmentForm';
import { EnrollmentNotice } from './EnrollmentNotice';
import { RoutineDetails } from './RoutineDetails';
import styles from './AssignRoutineForm.module.css';

const t = messages.routineAssignment.form;

/** Props of the assign routine form. */
export interface AssignRoutineFormProps {
  /** Client receiving the routine. */
  client: PersonOption;
  /** Programs offered in the filter. */
  programs: readonly ProgramOption[];
  /** Routines the role may pick, newest first (trainers: approved ones only). */
  routines: readonly AssignableRoutine[];
  /** Client's programs; `undefined` when they could not be loaded. */
  enrolledProgramIds: ReadonlySet<string> | undefined;
  /** Called with the validated request; a rejection is shown at the top of the form. */
  onSubmit: (input: AssignmentInput) => Promise<void>;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** Disables the controls while the request is being sent. */
  isSubmitting?: boolean;
}

/**
 * Form to assign a routine to the selected client (RF-28).
 *
 * @remarks
 * The client comes from the screen's picker, so it is read-only. Once a
 * routine is picked, its details and the enrollment check appear, so the
 * administrator reviews them before confirming. The browser only checks the
 * input; the server decides on enrollment and duplicates, and its answer
 * appears in the alert at the top.
 *
 * @param props - Form properties.
 */
export function AssignRoutineForm({
  client,
  programs,
  routines,
  enrolledProgramIds,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: AssignRoutineFormProps) {
  const [values, setValues] = useState<AssignmentFormValues>(() => initialAssignmentValues());
  const [errors, setErrors] = useState<AssignmentFormErrors>({});
  const [serverError, setServerError] = useState<string>();

  const offered = routinesOfProgram(routines, values.programId);
  const routine = offered.find((option) => option.id === values.routineId);

  /** Changes the program filter, dropping a routine the filter no longer offers. */
  function changeProgram(programId: string) {
    const stillOffered = routinesOfProgram(routines, programId).some(
      (option) => option.id === values.routineId,
    );
    setValues({ ...values, programId, routineId: stillOffered ? values.routineId : '' });
    setServerError(undefined);
  }

  /** Picks a routine; the previous server answer no longer applies. */
  function changeRoutine(routineId: string) {
    setValues({ ...values, routineId });
    setServerError(undefined);
  }

  /** Validates the fields and sends the assignment to the parent. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateAssignment(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setServerError(undefined);
    try {
      await onSubmit(toAssignmentInput(client.id, values));
    } catch (error) {
      setServerError(routineAssignmentErrorMessage(error));
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}
      <dl className={styles.locked}>
        <dt>{t.clientLabel}</dt>
        <dd>
          {client.name} · {client.email}
        </dd>
      </dl>
      <div className={styles.pair}>
        <SelectField
          label={t.programLabel}
          options={[
            { value: '', label: t.allPrograms },
            ...programs.map((program) => ({ value: program.id, label: program.name })),
          ]}
          value={values.programId}
          onChange={(event) => changeProgram(event.target.value)}
          disabled={isSubmitting}
        />
        <SelectField
          label={t.routineLabel}
          placeholder={t.routinePlaceholder}
          options={offered.map((option) => ({
            value: option.id,
            label: routineOptionLabel(option),
          }))}
          value={values.routineId}
          onChange={(event) => changeRoutine(event.target.value)}
          error={errors.routineId}
          hint={offered.length === 0 ? t.noRoutinesInProgram : undefined}
          required
          autoFocus
          disabled={isSubmitting}
        />
      </div>
      {routine !== undefined && (
        <>
          <RoutineDetails routine={routine} />
          <EnrollmentNotice
            check={enrollmentCheck(routine, enrolledProgramIds)}
            programName={routine.programName}
          />
        </>
      )}
      <div className={styles.pair}>
        <TextField
          type="date"
          label={t.startDateLabel}
          value={values.startDate}
          onChange={(event) => setValues({ ...values, startDate: event.target.value })}
          error={errors.startDate}
          required
          disabled={isSubmitting}
        />
        <TextField
          type="date"
          label={t.endDateLabel}
          value={values.endDate}
          min={values.startDate}
          onChange={(event) => setValues({ ...values, endDate: event.target.value })}
          error={errors.endDate}
          disabled={isSubmitting}
        />
      </div>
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
