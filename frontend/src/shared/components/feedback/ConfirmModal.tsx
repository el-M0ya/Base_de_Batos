import { Modal } from './Modal';
import { Button } from '../forms/Button';
import { messages } from '../../i18n/messages';
import styles from './ConfirmModal.module.css';

/** Props of the confirmation modal. */
export interface ConfirmModalProps {
  /** Whether the modal is open. The screen owns this state. */
  isOpen: boolean;
  /** Called when the user asks to close it (✕, Escape, click outside, or Cancel). */
  onClose: () => void;
  /** Title shown at the top; also the name screen readers announce. */
  title: string;
  /** Text shown before the item name. */
  messageBefore: string;
  /** The item name (rendered in bold). */
  itemName: string;
  /** Text shown after the item name. */
  messageAfter: string;
  /** Called when the user confirms the action. */
  onConfirm: () => void;
  /** Label for the confirm button. Defaults to "Eliminar". */
  confirmLabel?: string;
  /** Label for the cancel button. Defaults to "Cancelar". */
  cancelLabel?: string;
  /** Whether the confirm action is in progress. */
  isLoading?: boolean;
  /** Visual tone for the confirm button. Defaults to "danger" (red). */
  confirmTone?: 'danger' | 'primary';
  /** Close when clicking the dark area outside. Defaults to true. */
  closeOnBackdropClick?: boolean;
}

/**
 * Generic confirmation dialog for destructive actions.
 *
 * @remarks
 * Wraps the shared `Modal` with a standard footer containing Cancel and Confirm
 * buttons. The item name is rendered in bold between `messageBefore` and
 * `messageAfter` to match the pattern used in muscle-groups and other screens.
 *
 * @example
 * ```tsx
 * <ConfirmModal
 *   isOpen={deletingGroup !== undefined}
 *   onClose={() => setDeletingGroup(undefined)}
 *   title={t.delete.title}
 *   messageBefore={common.deleteConfirm.before}
 *   itemName={deletingGroup?.name ?? ''}
 *   messageAfter={common.deleteConfirm.after}
 *   onConfirm={deleteGroup}
 *   isLoading={deleteMutation.isPending}
 * />
 * ```
 */
export function ConfirmModal({
  isOpen,
  onClose,
  title,
  messageBefore,
  itemName,
  messageAfter,
  onConfirm,
  confirmLabel = messages.common.delete,
  cancelLabel = messages.common.cancel,
  isLoading = false,
  confirmTone = 'danger',
  closeOnBackdropClick = true,
}: ConfirmModalProps) {
  const isDanger = confirmTone === 'danger';
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      closeOnBackdropClick={closeOnBackdropClick}
      footer={
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? 'primary' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
            className={`${styles.confirmButton} ${isDanger ? styles.danger : ''}`}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className={styles.message}>
        {messageBefore}
        <strong>{itemName}</strong>
        {messageAfter}
      </p>
    </Modal>
  );
}
