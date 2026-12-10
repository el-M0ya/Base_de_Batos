import { useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import { programAccessErrorMessage } from '../api/programAccessErrorMessage';
import type { TrainerAuthorization } from '../api/types';
import { useDeleteAuthorization } from '../api/useProgramAccess';
import formStyles from '../components/ProgramAccessForm.module.css';
import styles from './DeleteAuthorizationDialog.module.css';

const t = messages.programAccess.authorizations.delete;

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Authorization to delete. */
  authorization: TrainerAuthorization;
  /** Closes the dialog without deleting. */
  onClose: () => void;
  /** Called once the authorization is deleted. */
  onDeleted: () => void;
}

/** Props of the delete confirmation dialog. */
export interface DeleteAuthorizationDialogProps extends Omit<DialogContentProps, 'authorization'> {
  /** Authorization to delete; the dialog is open while it is set. */
  authorization: TrainerAuthorization | undefined;
}

/** Explains the consequence and deletes on confirmation; failures stay in the dialog. */
function DialogContent({ authorization, onClose, onDeleted }: DialogContentProps) {
  const deleteMutation = useDeleteAuthorization();
  const [error, setError] = useState<string>();

  /** Deletes the authorization and reports failures inside the dialog. */
  async function confirm() {
    setError(undefined);
    try {
      await deleteMutation.mutateAsync(authorization);
      onDeleted();
    } catch (failure) {
      setError(programAccessErrorMessage(failure, 'deleteAuthorization'));
    }
  }

  return (
    <div className={formStyles.form}>
      {error !== undefined && <Alert>{error}</Alert>}
      <p className={styles.question}>
        {t.question(authorization.trainerName, authorization.programName)}
      </p>
      <p className={formStyles.hint}>{t.consequence}</p>
      <div className={formStyles.actions}>
        <Button variant="secondary" onClick={onClose} disabled={deleteMutation.isPending}>
          {messages.common.cancel}
        </Button>
        <Button
          onClick={() => void confirm()}
          isLoading={deleteMutation.isPending}
          className={styles.deleteButton}
        >
          {messages.common.delete}
        </Button>
      </div>
    </div>
  );
}

/**
 * Confirmation before deleting a trainer authorization.
 *
 * @remarks
 * Deleting removes the trainer's permission in the program: the backend stops
 * letting them generate or validate routines there (RF-18).
 *
 * @param props - Dialog properties.
 */
export function DeleteAuthorizationDialog({
  authorization,
  onClose,
  onDeleted,
}: DeleteAuthorizationDialogProps) {
  return (
    <Modal isOpen={authorization !== undefined} onClose={onClose} title={t.title}>
      {authorization !== undefined && (
        <DialogContent authorization={authorization} onClose={onClose} onDeleted={onDeleted} />
      )}
    </Modal>
  );
}
