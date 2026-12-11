import { useId, useState, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { TextField } from '../../../shared/components/forms/TextField';
import { messages } from '../../../shared/i18n/messages';
import { isIsoDate, todayIsoDate } from '../../../shared/utils/isoDate';
import { programAccessErrorMessage } from '../api/programAccessErrorMessage';
import {
  scopeAllows,
  scopeFromPermissions,
  type AuthorizationInput,
  type ProgramAccessOptions,
  type TrainerAuthorization,
} from '../api/types';
import styles from '../components/ProgramAccessForm.module.css';

const t = messages.programAccess.authorizations.form;
const errorTexts = messages.programAccess.errors;

/** Props of the authorization form. */
export interface AuthorizationFormProps {
  /** Trainers and programs to choose from when creating. */
  options: ProgramAccessOptions;
  /** Authorization being edited; omitted when creating a new one. */
  initialValue?: TrainerAuthorization | undefined;
  /** Called with the validated values; a rejection is shown in the form. */
  onSubmit: (input: AuthorizationInput) => Promise<void>;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** Disables the controls while the request is being sent. */
  isSubmitting?: boolean;
}

/** Field errors of the form. */
interface FormErrors {
  trainerId?: string;
  programId?: string;
  permissions?: string;
  startDate?: string;
  endDate?: string;
}

/** Props of one permission checkbox. */
interface PermissionChoiceProps {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}

/**
 * Checkbox with its name and a one-line description.
 *
 * @remarks
 * The whole card is the label, so clicking the description also toggles it.
 * `aria-labelledby` keeps the accessible name short ("Generar") and the
 * description is announced as such.
 */
function PermissionChoice({ label, hint, checked, onChange, disabled }: PermissionChoiceProps) {
  const id = useId();
  return (
    <label className={styles.choice}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-hint`}
      />
      <span className={styles.choiceText}>
        <span id={`${id}-name`} className={styles.choiceName}>
          {label}
        </span>
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      </span>
    </label>
  );
}

/**
 * Form to create or edit a trainer authorization (RF-16).
 *
 * @remarks
 * When editing, the trainer and program are the record's key, so they are
 * shown as read-only text; only the permissions and dates change. The form
 * checks what it can before sending (at least one permission, valid dates,
 * end not before start); duplicates and missing references come back from
 * the server and are shown in the alert above the fields.
 *
 * @param props - Form properties.
 */
export function AuthorizationForm({
  options,
  initialValue,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: AuthorizationFormProps) {
  const isEditing = initialValue !== undefined;
  const [trainerId, setTrainerId] = useState(initialValue?.trainerId ?? '');
  const [programId, setProgramId] = useState(initialValue?.programId ?? '');
  const [canGenerate, setCanGenerate] = useState(
    initialValue !== undefined && scopeAllows(initialValue.scope, 'generate'),
  );
  const [canValidate, setCanValidate] = useState(
    initialValue !== undefined && scopeAllows(initialValue.scope, 'validate'),
  );
  const [startDate, setStartDate] = useState(initialValue?.startDate ?? todayIsoDate());
  const [endDate, setEndDate] = useState(initialValue?.endDate ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string>();
  const permissionsErrorId = useId();

  /** Validates the fields and sends the authorization to the parent. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const scope = scopeFromPermissions(canGenerate, canValidate);
    const nextErrors: FormErrors = {};
    if (trainerId === '') nextErrors.trainerId = t.trainerRequired;
    if (programId === '') nextErrors.programId = t.programRequired;
    if (scope === null) nextErrors.permissions = t.permissionRequired;
    if (!isIsoDate(startDate)) nextErrors.startDate = t.startDateRequired;
    if (endDate !== '' && !isIsoDate(endDate)) nextErrors.endDate = errorTexts.invalidDate;
    else if (endDate !== '' && endDate < startDate)
      nextErrors.endDate = errorTexts.invalidDateRange;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || scope === null) return;

    setServerError(undefined);
    try {
      await onSubmit({
        trainerId,
        programId,
        scope,
        startDate,
        endDate: endDate === '' ? null : endDate,
      });
    } catch (error) {
      setServerError(
        programAccessErrorMessage(error, isEditing ? 'updateAuthorization' : 'createAuthorization'),
      );
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {serverError !== undefined && <Alert>{serverError}</Alert>}

      {isEditing ? (
        <dl className={styles.locked}>
          <div>
            <dt>{t.trainerLabel}</dt>
            <dd>{initialValue.trainerName}</dd>
          </div>
          <div>
            <dt>{t.programLabel}</dt>
            <dd>{initialValue.programName}</dd>
          </div>
        </dl>
      ) : (
        <>
          <SelectField
            label={t.trainerLabel}
            placeholder={t.trainerPlaceholder}
            options={options.trainers.map((trainer) => ({
              value: trainer.id,
              label: `${trainer.name} · ${trainer.email}`,
            }))}
            value={trainerId}
            onChange={(event) => setTrainerId(event.target.value)}
            error={errors.trainerId}
            required
            autoFocus
            disabled={isSubmitting}
          />
          <SelectField
            label={t.programLabel}
            placeholder={t.programPlaceholder}
            options={options.programs.map((program) => ({
              value: program.id,
              label: program.name,
            }))}
            value={programId}
            onChange={(event) => setProgramId(event.target.value)}
            error={errors.programId}
            required
            disabled={isSubmitting}
          />
        </>
      )}

      <fieldset
        className={styles.choices}
        aria-describedby={errors.permissions === undefined ? undefined : permissionsErrorId}
      >
        <legend>{t.permissionsLegend}</legend>
        <PermissionChoice
          label={t.generateLabel}
          hint={t.generateHint}
          checked={canGenerate}
          onChange={setCanGenerate}
          disabled={isSubmitting}
        />
        <PermissionChoice
          label={t.validateLabel}
          hint={t.validateHint}
          checked={canValidate}
          onChange={setCanValidate}
          disabled={isSubmitting}
        />
        {errors.permissions !== undefined && (
          <p id={permissionsErrorId} className={styles.error} role="alert">
            {errors.permissions}
          </p>
        )}
      </fieldset>

      <div className={styles.dates}>
        <TextField
          type="date"
          label={t.startDateLabel}
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          error={errors.startDate}
          required
          disabled={isSubmitting}
        />
        <TextField
          type="date"
          label={t.endDateLabel}
          value={endDate}
          min={startDate}
          onChange={(event) => setEndDate(event.target.value)}
          error={errors.endDate}
          hint={t.endDateHint}
          disabled={isSubmitting}
        />
      </div>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {messages.common.cancel}
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {t.save}
        </Button>
      </div>
    </form>
  );
}
