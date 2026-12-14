import { messages } from '../../shared/i18n/messages';
import {
  USER_NAME_MAX_LENGTH,
  type CreateUserInput,
  type UpdateUserInput,
  type UserAccount,
  type UserFormFieldErrors,
  type UserRole,
} from '../../shared/types/users';
import type { Site } from '../../shared/types/site';
import { passwordLengthError } from './resetPasswordForm';

const v = messages.users.validation;

/**
 * Specialties offered in the select: the backend `TrainerSpecialty` values.
 *
 * @remarks
 * `ROUTINE_EDITOR` is left out on purpose: it reads like a system value, not a
 * trainer's specialty. An account that already has it still shows its label.
 */
export const SELECTABLE_SPECIALTIES: readonly string[] = [
  'GENERAL',
  'HIPERTROFIA',
  'CARDIO',
  'REHABILITACION',
  'FUNCIONAL',
];

/** Specialty a new trainer starts with (the backend default). */
export const DEFAULT_SPECIALTY = 'GENERAL';

/** Ages the backend accepts for a client (`ClientProfileRequest`: 14–100). */
export const CLIENT_AGE = { min: 14, max: 100 } as const;

/** Whether the form creates an account or edits one. */
export type UserFormMode = 'create' | 'edit';

/**
 * What the administrator has entered, as the inputs hold it.
 *
 * @remarks
 * Numbers stay strings so a field can be empty while typing. In edit mode the
 * email and role are shown but not sent.
 */
export interface UserFormValues {
  /** Full name. */
  name: string;
  /** Email. */
  email: string;
  /** Password (create only). */
  password: string;
  /** Role; `''` while none is chosen. */
  role: UserRole | '';
  /** Trainer specialty (backend value, e.g. `GENERAL`). */
  specialty: string;
  /** Client age, as typed. */
  age: string;
  /** Client site id, as typed. */
  idSite: string;
}

/** Simple email shape: something@something.something. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Whole positive numbers only, as typed. */
const DIGITS_PATTERN = /^\d+$/;

/** Roles the form can create. */
const ROLES: readonly string[] = ['administrator', 'trainer', 'client'];

/**
 * Values of an empty create form.
 *
 * @returns A client with the default specialty ready if the role changes to trainer.
 */
export function emptyUserForm(): UserFormValues {
  return {
    name: '',
    email: '',
    password: '',
    role: 'client',
    specialty: DEFAULT_SPECIALTY,
    age: '',
    idSite: '',
  };
}

/**
 * Values of the edit form for an existing account.
 *
 * @param user - Account being edited.
 */
export function userFormValuesFrom(user: UserAccount): UserFormValues {
  return {
    name: user.name,
    email: user.email,
    password: '',
    role: user.role,
    specialty: user.trainerProfile?.specialty ?? DEFAULT_SPECIALTY,
    age: user.clientProfile === undefined ? '' : String(user.clientProfile.age),
    idSite: user.clientProfile === undefined ? '' : String(user.clientProfile.idSite),
  };
}

/**
 * Spanish label of a backend specialty; an unknown value is shown as it comes.
 *
 * @param specialty - Backend value, e.g. `REHABILITACION`.
 */
export function specialtyLabel(specialty: string): string {
  const labels: Readonly<Record<string, string>> = messages.users.specialties;
  return labels[specialty] ?? specialty;
}

/**
 * Options of the specialty select.
 *
 * @remarks
 * When the current value is not selectable (`ROUTINE_EDITOR` or an old value),
 * it is added so the select shows what the account really has.
 *
 * @param current - Specialty currently in the form.
 */
export function specialtyOptions(current: string): { value: string; label: string }[] {
  const values = SELECTABLE_SPECIALTIES.includes(current)
    ? SELECTABLE_SPECIALTIES
    : [...SELECTABLE_SPECIALTIES, current];
  return values.map((value) => ({ value, label: specialtyLabel(value) }));
}

/**
 * Options of the site select: every site by name, plus the client's current
 * site when it is not in the list.
 *
 * @remarks
 * The option value is the site id as text, the same as `UserFormValues.idSite`.
 * A client may point to a site that no longer exists; it is offered as
 * "Sede #id" so the select still shows what the account has.
 *
 * @param sites - Sites from `GET /sites`.
 * @param currentIdSite - Site currently in the form, or `''`.
 */
export function siteOptions(
  sites: readonly Site[],
  currentIdSite: string,
): { value: string; label: string }[] {
  const options = sites.map((site) => ({ value: site.id, label: site.name }));
  if (currentIdSite !== '' && !sites.some((site) => site.id === currentIdSite)) {
    options.push({ value: currentIdSite, label: messages.users.form.missingSite(currentIdSite) });
  }
  return options;
}

/** Checks the client age: whole number within {@link CLIENT_AGE}. */
function isValidAge(age: string): boolean {
  const trimmed = age.trim();
  if (!DIGITS_PATTERN.test(trimmed)) return false;
  const value = Number(trimmed);
  return value >= CLIENT_AGE.min && value <= CLIENT_AGE.max;
}

/** Checks the site id: whole number greater than zero. */
function isValidSiteId(idSite: string): boolean {
  const trimmed = idSite.trim();
  return DIGITS_PATTERN.test(trimmed) && Number(trimmed) > 0;
}

/**
 * Validates the form before anything is sent.
 *
 * @remarks
 * Both modes check the name (not empty once trimmed, at most
 * {@link USER_NAME_MAX_LENGTH} characters) and the profile of the role: a
 * specialty for trainers, an age of 14–100 and a site id for clients.
 * Only creation checks email, password (8–256 characters, like every password
 * in the app) and role, which edit mode does not send.
 *
 * @param values - Form values.
 * @param mode - Create or edit.
 * @returns The field errors; empty when the form is valid.
 */
export function validateUserForm(values: UserFormValues, mode: UserFormMode): UserFormFieldErrors {
  const errors: UserFormFieldErrors = {};

  const name = values.name.trim();
  if (name === '') {
    errors.name = v.nameRequired;
  } else if (name.length > USER_NAME_MAX_LENGTH) {
    errors.name = v.nameTooLong(USER_NAME_MAX_LENGTH);
  }

  if (mode === 'create') {
    const email = values.email.trim();
    if (email === '') {
      errors.email = v.emailRequired;
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = v.emailInvalid;
    }
    const passwordError = passwordLengthError(values.password);
    if (passwordError !== undefined) {
      errors.password = passwordError;
    }
    if (!ROLES.includes(values.role)) {
      errors.role = v.roleInvalid;
    }
  }

  // A new trainer must pick a listed specialty; an edited one may keep its own.
  const specialtyAllowed =
    mode === 'create' ? SELECTABLE_SPECIALTIES.includes(values.specialty) : values.specialty !== '';
  if (values.role === 'trainer' && !specialtyAllowed) {
    errors.specialty = v.specialtyInvalid;
  }

  if (values.role === 'client') {
    if (!isValidAge(values.age)) {
      errors.age = v.ageInvalid(CLIENT_AGE.min, CLIENT_AGE.max);
    }
    if (!isValidSiteId(values.idSite)) {
      errors.idSite = v.siteRequired;
    }
  }

  return errors;
}

/**
 * Whether a validation result has any error.
 *
 * @param errors - Result of {@link validateUserForm}.
 */
export function hasErrors(errors: UserFormFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Builds the create request from valid values.
 *
 * @param values - Values that passed {@link validateUserForm} in create mode.
 */
export function toCreateInput(values: UserFormValues): CreateUserInput {
  const role = values.role as UserRole;
  const input: CreateUserInput = {
    name: values.name.trim(),
    email: values.email.trim(),
    password: values.password,
    role,
  };
  if (role === 'trainer') {
    input.specialty = values.specialty;
  }
  if (role === 'client') {
    input.age = Number(values.age.trim());
    input.idSite = Number(values.idSite.trim());
  }
  return input;
}

/**
 * Builds the update request with only what changed.
 *
 * @remarks
 * The role and email are never sent. A client profile changes whole (age and
 * site together), as the backend expects.
 *
 * @param values - Values that passed {@link validateUserForm} in edit mode.
 * @param user - Account as it was before editing.
 * @returns The changes; an empty object when nothing changed.
 */
export function toUpdateInput(values: UserFormValues, user: UserAccount): UpdateUserInput {
  const input: UpdateUserInput = {};

  const name = values.name.trim();
  if (name !== user.name) {
    input.name = name;
  }

  if (user.role === 'trainer' && values.specialty !== user.trainerProfile?.specialty) {
    input.trainerProfile = { specialty: values.specialty };
  }

  if (user.role === 'client') {
    const age = Number(values.age.trim());
    const idSite = Number(values.idSite.trim());
    if (age !== user.clientProfile?.age || idSite !== user.clientProfile.idSite) {
      input.clientProfile = { age, idSite };
    }
  }

  return input;
}
