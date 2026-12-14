import { Modal } from '../../shared/components/feedback/Modal';
import { messages } from '../../shared/i18n/messages';
import type { ChangePasswordInput } from './api/useChangePassword';
import { ChangePasswordForm } from './ChangePasswordForm';

/** Props of the change password dialog. */
export interface ChangePasswordDialogProps {
  /** Whether the dialog is open. The page owns this state. */
  isOpen: boolean;
  /** Whether the change is being saved. */
  isSaving: boolean;
  /** Message of the last server error, if any. */
  serverError: string | null;
  /** Called with both passwords once the form is valid. */
  onSubmit: (input: ChangePasswordInput) => void;
  /** Asks to close it (✕, Escape, "Cancelar"). */
  onClose: () => void;
}

/**
 * "Cambiar contraseña" dialog (frontend_models/settings/change_password_pc_view).
 *
 * @remarks
 * The shared `Modal`: focus moves inside and, when it closes, goes back to
 * the "Cambiar contraseña" button that opened it. It does not close on a click
 * outside, so typed passwords are not lost by accident, and it fills the
 * screen on phones.
 *
 * @param props - Dialog properties.
 */
export function ChangePasswordDialog({
  isOpen,
  isSaving,
  serverError,
  onSubmit,
  onClose,
}: ChangePasswordDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={messages.settings.changePassword.title}
      closeOnBackdropClick={false}
      fullScreenOnPhone
    >
      <ChangePasswordForm
        isSaving={isSaving}
        serverError={serverError}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
}
