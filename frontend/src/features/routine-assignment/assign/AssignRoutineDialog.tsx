import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { Modal } from '../../../shared/components/feedback/Modal';
import { messages } from '../../../shared/i18n/messages';
import type { StaffRole } from '../../../shared/types/roles';
import type { PersonOption } from '../../../shared/types/users';
import type { AssignmentInput } from '../api/types';
import {
  useAssignableRoutines,
  useAssignmentOptions,
  useClientPrograms,
  useCreateAssignment,
} from '../api/useRoutineAssignment';
import { AssignRoutineForm } from './AssignRoutineForm';
import { routinesOfferedTo } from './assignmentForm';

const t = messages.routineAssignment.form;

/** Props shared by the dialog and its body. */
interface DialogContentProps {
  /** Staff role of the session. */
  role: StaffRole;
  /** Client receiving the routine. */
  client: PersonOption;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called with the saved request once the assignment exists. */
  onSaved: (input: AssignmentInput) => void;
}

/** Props of the assign routine dialog. */
export interface AssignRoutineDialogProps extends DialogContentProps {
  /** Whether the dialog is visible. */
  isOpen: boolean;
}

/**
 * Loads what the form needs and saves the assignment.
 *
 * @remarks
 * The queries are usually cached already (the screen loaded them), so the
 * dialog opens without a spinner. If the client's programs fail, the form
 * still works and the enrollment check says it could not be made. `Modal`
 * only renders its children while open, so the form starts clean every time.
 */
function DialogContent({ role, client, onClose, onSaved }: DialogContentProps) {
  const optionsQuery = useAssignmentOptions(role);
  const routinesQuery = useAssignableRoutines(role);
  const programsQuery = useClientPrograms(role, client.id);
  const createMutation = useCreateAssignment();

  /** Saves the assignment; a rejection propagates to the form, which shows it. */
  async function save(input: AssignmentInput) {
    await createMutation.mutateAsync(input);
    onSaved(input);
  }

  if (optionsQuery.isError || routinesQuery.isError) return <Alert>{t.loadError}</Alert>;
  if (optionsQuery.data === undefined || routinesQuery.data === undefined) {
    return <LoadingState message={t.loading} />;
  }
  const routines = routinesOfferedTo(role, routinesQuery.data);
  if (routines.length === 0) {
    return <Alert variant="info">{role === 'trainer' ? t.noRoutinesTrainer : t.noRoutines}</Alert>;
  }

  return (
    <AssignRoutineForm
      client={client}
      programs={optionsQuery.data.programs}
      routines={routines}
      enrolledProgramIds={
        programsQuery.data === undefined
          ? undefined
          : new Set(programsQuery.data.map((program) => program.id))
      }
      onSubmit={save}
      onCancel={onClose}
      isSubmitting={createMutation.isPending}
    />
  );
}

/**
 * Dialog where a trainer or an administrator assigns a routine to the selected client.
 *
 * @remarks
 * Container of `AssignRoutineForm`: it owns the data (queries and mutation)
 * while the form only handles fields and validation. Full screen on phones,
 * as the mobile prototype's sheet.
 *
 * @param props - Dialog properties.
 */
export function AssignRoutineDialog({ isOpen, onClose, ...rest }: AssignRoutineDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.title} fullScreenOnPhone>
      <DialogContent onClose={onClose} {...rest} />
    </Modal>
  );
}
