/**
 * Presentational user form, for creating and editing accounts (E4-06).
 *
 * @remarks
 * Receives everything through props: it does not call the API. It shows the
 * fields of the selected role (trainer: specialty; client: age and site) and
 * the field and server errors. `UserFormContainer` owns the values and the
 * validation (`userForm.ts`).
 */
import type { UserRole, UserFormFieldErrors } from '../../shared/types/users';
import { USER_NAME_MAX_LENGTH } from '../../shared/types/users';
import { messages } from '../../shared/i18n/messages';
import { TextField } from '../../shared/components/forms/TextField';
import { SelectField } from '../../shared/components/forms/SelectField';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { CLIENT_AGE, specialtyOptions, type UserFormMode, type UserFormValues } from './userForm';
import styles from './UserFormView.module.css';

const form = messages.users.form;

/** Sites offered in the client's "Sede" select. */
export interface SiteChoices {
  /** Options built by `siteOptions` (value = site id as text). */
  options: { value: string; label: string }[];
  /** `true` while the sites load. */
  loading: boolean;
  /** `true` when the sites could not be loaded. */
  failed: boolean;
}

/**
 * Props of `UserFormView`.
 */
export interface UserFormViewProps {
  /** Create a new account or edit an existing one. */
  mode: UserFormMode;
  /** Current values. In edit mode, email and role are shown read-only. */
  values: UserFormValues;
  /** Sites for the client's "Sede" select. */
  sites: SiteChoices;
  /** Field errors. */
  fieldErrors: UserFormFieldErrors;
  /** Server error, or `null`. */
  backendError: string | null;
  /** `true` while the form is being sent. */
  submitting: boolean;
  /** Called when a field changes. */
  onFieldChange: (field: keyof UserFormValues, value: string) => void;
  /** Sends the form. */
  onSubmit: () => void;
  /** Closes the form. */
  onCancel: () => void;
}

/** Label of each role. */
const ROLE_LABEL: Record<UserRole, string> = {
  administrator: form.roleAdministrator,
  trainer: form.roleTrainer,
  client: form.roleClient,
};

/** Role options of the select. */
const ROLE_OPTIONS = (Object.keys(ROLE_LABEL) as UserRole[]).map((value) => ({
  value,
  label: ROLE_LABEL[value],
}));

/**
 * User form.
 *
 * @remarks
 * It is shown inside a `Modal`, which already carries the title ("Nueva
 * cuenta" or "Editar cuenta"). In edit mode the email and role cannot change,
 * so they appear as a grey line instead of disabled inputs. A client's site
 * is picked by name; the select stays disabled while the sites load or when
 * there are none. Buttons on the
 * right, like the Sedes form: Cancelar, then the main action.
 */
export function UserFormView({
  mode,
  values,
  sites,
  fieldErrors,
  backendError,
  submitting,
  onFieldChange,
  onSubmit,
  onCancel,
}: UserFormViewProps) {
  const creating = mode === 'create';
  // Loaded fine but empty: a client cannot be saved until a site exists.
  const noSites = !sites.loading && !sites.failed && sites.options.length === 0;

  return (
    <>
      {backendError && <Alert>{backendError}</Alert>}

      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {!creating && values.role !== '' && (
          <p className={styles.account}>
            {values.email} · {ROLE_LABEL[values.role]}
          </p>
        )}

        <TextField
          label={form.nameLabel}
          placeholder={form.namePlaceholder}
          value={values.name}
          onChange={(event) => onFieldChange('name', event.target.value)}
          error={fieldErrors.name}
          maxLength={USER_NAME_MAX_LENGTH}
          autoComplete="off"
          required
        />

        {creating && (
          <>
            <TextField
              label={form.emailLabel}
              placeholder={form.emailPlaceholder}
              type="email"
              value={values.email}
              onChange={(event) => onFieldChange('email', event.target.value)}
              error={fieldErrors.email}
              autoComplete="off"
              required
            />
            <TextField
              label={form.passwordLabel}
              placeholder={form.passwordPlaceholder}
              type="password"
              value={values.password}
              onChange={(event) => onFieldChange('password', event.target.value)}
              error={fieldErrors.password}
              autoComplete="new-password"
              required
            />
            <SelectField
              label={form.roleLabel}
              options={ROLE_OPTIONS}
              value={values.role}
              onChange={(event) => onFieldChange('role', event.target.value)}
              error={fieldErrors.role}
              required
              placeholder={form.roleSelect}
            />
          </>
        )}

        {values.role === 'trainer' && (
          <SelectField
            label={form.specialtyLabel}
            options={specialtyOptions(values.specialty)}
            value={values.specialty}
            onChange={(event) => onFieldChange('specialty', event.target.value)}
            error={fieldErrors.specialty}
            required
          />
        )}

        {values.role === 'client' && (
          <>
            <TextField
              label={form.ageLabel}
              type="number"
              inputMode="numeric"
              min={CLIENT_AGE.min}
              max={CLIENT_AGE.max}
              value={values.age}
              onChange={(event) => onFieldChange('age', event.target.value)}
              error={fieldErrors.age}
              required
            />
            <SelectField
              label={form.siteLabel}
              options={sites.options}
              value={values.idSite}
              onChange={(event) => onFieldChange('idSite', event.target.value)}
              placeholder={sites.loading ? form.sitesLoading : form.siteSelect}
              error={fieldErrors.idSite ?? (sites.failed ? form.sitesFailed : undefined)}
              hint={noSites ? form.noSites : undefined}
              disabled={sites.loading || sites.options.length === 0}
              required
            />
          </>
        )}

        <div className={styles.actions}>
          <Button variant="secondary" type="button" onClick={onCancel}>
            {messages.common.cancel}
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {creating ? form.createButton : messages.common.saveChanges}
          </Button>
        </div>
      </form>
    </>
  );
}
