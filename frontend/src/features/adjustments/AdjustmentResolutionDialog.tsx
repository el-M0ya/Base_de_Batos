import { Alert } from '../../shared/components/Alert';
import { LoadingState } from '../../shared/components/LoadingState';
import { Modal } from '../../shared/components/Modal';
import { messages } from '../../shared/i18n/messages';
import { AdjustmentRequestDetails } from './AdjustmentRequestDetails';
import { AdjustmentResolutionForm } from './AdjustmentResolutionForm';
import type { AdjustmentRequest, AdjustmentResolutionInput } from './types';
import { useResolveAdjustmentRequest, useResultingRoutineOptions } from './useAdjustments';
import styles from './AdjustmentResolutionDialog.module.css';

const t = messages.adjustments.resolutionForm;

/** Props of the dialog body. */
interface DialogContentProps {
  /** Request being resolved. */
  request: AdjustmentRequest;
  /** Authenticated trainer. */
  trainerId: string;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called with the resolved request once it is saved. */
  onResolved: (request: AdjustmentRequest) => void;
}

/** Props of the resolution dialog. */
export interface AdjustmentResolutionDialogProps extends Omit<DialogContentProps, 'request'> {
  /** Request to resolve; the dialog is open while it is defined. */
  request: AdjustmentRequest | undefined;
}

/** Loads the resulting-routine options and saves the resolution. */
function DialogContent({ request, trainerId, onClose, onResolved }: DialogContentProps) {
  const routinesQuery = useResultingRoutineOptions(request.id);
  const resolveMutation = useResolveAdjustmentRequest(trainerId);

  /** Saves the result; a rejection propagates to the form, which shows it. */
  async function resolveRequest(input: AdjustmentResolutionInput) {
    const resolved = await resolveMutation.mutateAsync({ requestId: request.id, input });
    onResolved(resolved);
  }

  function renderForm() {
    if (routinesQuery.isError) return <Alert>{t.resultingRoutinesError}</Alert>;
    if (routinesQuery.data === undefined) {
      return <LoadingState message={t.resultingRoutinesLoading} />;
    }
    return (
      <AdjustmentResolutionForm
        resultingRoutines={routinesQuery.data}
        onSubmit={resolveRequest}
        onCancel={onClose}
        isSubmitting={resolveMutation.isPending}
      />
    );
  }

  return (
    <div className={styles.body}>
      <AdjustmentRequestDetails request={request} />
      {renderForm()}
    </div>
  );
}

/**
 * Dialog where the selected trainer resolves an adjustment request.
 *
 * @remarks
 * Container of `AdjustmentResolutionForm`, like `AdjustmentRequestDialog`
 * is for the client. `Modal` only renders its children while open, so the
 * options query runs only for the request being resolved.
 *
 * @param props - Dialog properties.
 */
export function AdjustmentResolutionDialog({
  request,
  onClose,
  ...rest
}: AdjustmentResolutionDialogProps) {
  return (
    <Modal isOpen={request !== undefined} onClose={onClose} title={t.title}>
      {request !== undefined && <DialogContent request={request} onClose={onClose} {...rest} />}
    </Modal>
  );
}
