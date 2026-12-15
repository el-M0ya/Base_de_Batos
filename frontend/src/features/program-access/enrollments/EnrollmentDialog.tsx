import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import type { StaffRole } from '../../../shared/types/roles';
import type { EnrollmentInput, PersonOption } from '../api/types';
import {
  useClientEnrollments,
  useCreateEnrollment,
  useEnrollmentOptions,
} from '../api/useProgramAccess';
import { EnrollmentForm } from './EnrollmentForm';

const t = messages.programAccess.enrollments.form;

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Staff role of the session. */
  role: StaffRole;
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
function DialogContent({ role, client, onClose, onSaved }: DialogContentProps) {
  const optionsQuery = useEnrollmentOptions(role);
  const enrollmentsQuery = useClientEnrollments(role, client.id);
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
  // A trainer without authorizations has no program to offer: say why.
  if (role === 'trainer' && optionsQuery.data.programs.length === 0) {
    return <Alert variant="info">{t.noProgramsTrainer}</Alert>;
  }
  const enrolled = new Set(enrollmentsQuery.data.map((enrollment) => enrollment.programId));
  const available = optionsQuery.data.programs.filter((program) => !enrolled.has(program.id));
  if (available.length === 0) {
    return (
      <Alert variant="info">{role === 'trainer' ? t.allEnrolledTrainer : t.allEnrolled}</Alert>
    );
  }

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
 * Dialog where a trainer or an administrator enrolls the selected client in a program.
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
