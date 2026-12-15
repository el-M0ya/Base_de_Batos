import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import type { EnrollmentInput, PersonOption } from '../api/types';
import {
  useClientEnrollments,
  useCreateEnrollment,
  useProgramAccessOptions,
} from '../api/useProgramAccess';
import { EnrollmentForm } from './EnrollmentForm';

const t = messages.programAccess.enrollments.form;

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Client to enroll. */
  client: PersonOption;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called once the enrollment is saved. */
  onSaved: () => void;
}

/** Props of the enrollment dialog. */
export interface EnrollmentDialogProps extends DialogContentProps {
  /** Whether the dialog is visible. */
  isOpen: boolean;
}

/**
 * Works out which programs the client can still join and saves the enrollment.
 *
 * @remarks
 * Both queries are usually cached already (the screen loaded them), so the
 * dialog opens without a spinner. `Modal` only renders its children while
 * open, so the form starts from a clean state every time.
 */
function DialogContent({ client, onClose, onSaved }: DialogContentProps) {
  const optionsQuery = useProgramAccessOptions();
  const enrollmentsQuery = useClientEnrollments(client.id);
  const createMutation = useCreateEnrollment();

  /** Saves the enrollment; a rejection propagates to the form, which shows it. */
  async function save(input: EnrollmentInput) {
    await createMutation.mutateAsync(input);
    onSaved();
  }

  if (optionsQuery.isError || enrollmentsQuery.isError) return <Alert>{t.optionsError}</Alert>;
  if (optionsQuery.data === undefined || enrollmentsQuery.data === undefined) {
    return <LoadingState message={t.optionsLoading} />;
  }
  const enrolled = new Set(enrollmentsQuery.data.map((enrollment) => enrollment.programId));
  const available = optionsQuery.data.programs.filter((program) => !enrolled.has(program.id));
  if (available.length === 0) return <Alert variant="info">{t.allEnrolled}</Alert>;

  return (
    <EnrollmentForm
      client={client}
      programs={available}
      onSubmit={save}
      onCancel={onClose}
      isSubmitting={createMutation.isPending}
    />
  );
}

/**
 * Dialog where an administrator enrolls the selected client in a program.
 *
 * @remarks
 * Container of `EnrollmentForm`: it owns the data (queries and mutation)
 * while the form only handles fields and validation.
 *
 * @param props - Dialog properties.
 */
export function EnrollmentDialog({ isOpen, onClose, ...rest }: EnrollmentDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.title}>
      <DialogContent onClose={onClose} {...rest} />
    </Modal>
  );
}
