import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import type { AuthorizationInput, TrainerAuthorization } from '../api/types';
import {
  useCreateAuthorization,
  useProgramAccessOptions,
  useUpdateAuthorization,
} from '../api/useProgramAccess';
import { AuthorizationForm } from './AuthorizationForm';

const t = messages.programAccess.authorizations.form;

/** What the dialog saved, so the screen can confirm it. */
export type AuthorizationSaveKind = 'created' | 'updated';

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Authorization to edit; omitted to create a new one. */
  authorization?: TrainerAuthorization | undefined;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called once the authorization is saved. */
  onSaved: (kind: AuthorizationSaveKind) => void;
}

/** Props of the authorization dialog. */
export interface AuthorizationDialogProps extends DialogContentProps {
  /** Whether the dialog is visible. */
  isOpen: boolean;
}

/**
 * Loads the form options and saves the authorization.
 *
 * @remarks
 * `Modal` only renders its children while open, so the form starts from a
 * clean state every time the dialog opens.
 */
function DialogContent({ authorization, onClose, onSaved }: DialogContentProps) {
  const optionsQuery = useProgramAccessOptions();
  const createMutation = useCreateAuthorization();
  const updateMutation = useUpdateAuthorization();

  /** Saves the authorization; a rejection propagates to the form, which shows it. */
  async function save(input: AuthorizationInput) {
    if (authorization === undefined) {
      await createMutation.mutateAsync(input);
      onSaved('created');
    } else {
      await updateMutation.mutateAsync(input);
      onSaved('updated');
    }
  }

  if (optionsQuery.isError) return <Alert>{t.optionsError}</Alert>;
  if (optionsQuery.data === undefined) return <LoadingState message={t.optionsLoading} />;
  const { trainers, programs } = optionsQuery.data;
  if (authorization === undefined && (trainers.length === 0 || programs.length === 0)) {
    return <Alert variant="info">{t.noOptions}</Alert>;
  }

  return (
    <AuthorizationForm
      options={optionsQuery.data}
      initialValue={authorization}
      onSubmit={save}
      onCancel={onClose}
      isSubmitting={createMutation.isPending || updateMutation.isPending}
    />
  );
}

/**
 * Dialog where an administrator creates or edits a trainer authorization.
 *
 * @remarks
 * Container of `AuthorizationForm`: it owns the data (options query and
 * mutations) while the form only handles fields and validation.
 *
 * @param props - Dialog properties.
 */
export function AuthorizationDialog({ isOpen, onClose, ...rest }: AuthorizationDialogProps) {
  const title = rest.authorization === undefined ? t.createTitle : t.editTitle;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <DialogContent onClose={onClose} {...rest} />
    </Modal>
  );
}
