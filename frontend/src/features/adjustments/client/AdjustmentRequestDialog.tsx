import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentRequestForm } from './AdjustmentRequestForm';
import type { AdjustmentRequest, AdjustmentRequestInput } from '../api/types';
import { useAdjustmentRequestOptions, useCreateAdjustmentRequest } from '../api/useAdjustments';

const t = messages.adjustments.requestForm;

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Authenticated client. */
  clientId: string;
  /** Routines that already have an open request (R12). */
  openRoutineIds: ReadonlySet<string>;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called with the new request once it is saved. */
  onCreated: (request: AdjustmentRequest) => void;
}

/** Props of the adjustment request dialog. */
export interface AdjustmentRequestDialogProps extends DialogContentProps {
  /** Whether the dialog is visible. */
  isOpen: boolean;
}

/**
 * Loads the form options and sends the new request.
 *
 * @remarks
 * `Modal` only renders its children while open, so these queries run only
 * when the client opens the dialog.
 */
function DialogContent({ clientId, openRoutineIds, onClose, onCreated }: DialogContentProps) {
  const optionsQuery = useAdjustmentRequestOptions(clientId);
  const createMutation = useCreateAdjustmentRequest(clientId);

  /** Saves the request; a rejection propagates to the form, which shows it. */
  async function createRequest(input: AdjustmentRequestInput) {
    const created = await createMutation.mutateAsync(input);
    onCreated(created);
  }

  if (optionsQuery.isError) return <Alert>{t.optionsError}</Alert>;
  if (optionsQuery.data === undefined) return <LoadingState message={t.optionsLoading} />;
  if (optionsQuery.data.routines.length === 0) {
    return <Alert variant="info">{t.noRoutines}</Alert>;
  }

  return (
    <AdjustmentRequestForm
      options={optionsQuery.data}
      openRoutineIds={openRoutineIds}
      onSubmit={createRequest}
      onCancel={onClose}
      isSubmitting={createMutation.isPending}
    />
  );
}

/**
 * Dialog where a client creates an adjustment request.
 *
 * @remarks
 * Container of `AdjustmentRequestForm`: it owns the data (options query and
 * create mutation) while the form only handles fields and validation.
 *
 * @param props - Dialog properties.
 */
export function AdjustmentRequestDialog({
  isOpen,
  onClose,
  ...rest
}: AdjustmentRequestDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.title}>
      <DialogContent onClose={onClose} {...rest} />
    </Modal>
  );
}
