import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { ClientPicker } from '../../shared/components/forms/ClientPicker';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import type { StaffRole } from '../../shared/types/roles';
import type { PersonOption } from '../../shared/types/users';
import { todayIsoDate } from '../../shared/utils/isoDate';
import { withRoutines, type AssignmentInput } from './api/types';
import {
  useAssignableRoutines,
  useAssignmentOptions,
  useClientAssignments,
  useClientPrograms,
} from './api/useRoutineAssignment';
import { AssignmentCardList } from './AssignmentCardList';
import { AssignRoutineDialog } from './assign/AssignRoutineDialog';
import { EnrolledPrograms } from './EnrolledPrograms';
import styles from './RoutineAssignmentView.module.css';

const t = messages.routineAssignment;

/** Props of the client card. */
interface ClientCardProps {
  /** Staff role of the session. */
  role: StaffRole;
  /** Active clients to choose from. */
  clients: readonly PersonOption[];
  /** Client the screen shows. */
  client: PersonOption;
  /** Called with the newly chosen client. */
  onChange: (clientId: string) => void;
  /** Opens the assign routine dialog. */
  onAssign: () => void;
}

/**
 * Client picker with the "Asignar rutina" button and the client's enrolled programs.
 *
 * @remarks
 * A separate component so the programs query only runs once a client exists.
 * The button sits in the card, next to the client it acts on (prototype).
 *
 * @param props - Card properties.
 */
function ClientCard({ role, clients, client, onChange, onAssign }: ClientCardProps) {
  const programsQuery = useClientPrograms(role, client.id);
  return (
    <ClientPicker
      clients={clients}
      clientId={client.id}
      onChange={onChange}
      action={
        <Button icon={<Plus size={18} aria-hidden="true" />} onClick={onAssign}>
          {t.assignButton}
        </Button>
      }
    >
      <EnrolledPrograms programs={programsQuery.data} isError={programsQuery.isError} />
    </ClientPicker>
  );
}

/** Props of the assignment list of one client. */
interface ClientAssignmentsProps {
  /** Staff role of the session. */
  role: StaffRole;
  /** Client whose assignments are listed. */
  clientId: string;
}

/**
 * Active assignments of the selected client: error, loading, empty state, or
 * the cards.
 *
 * @remarks
 * Cards show the program and status of their routine, joined from the routine
 * list. If only that list fails (in real mode `GET /routines` does not exist
 * yet), the assignments are still shown, without those two values.
 *
 * @param props - List properties.
 */
function ClientAssignments({ role, clientId }: ClientAssignmentsProps) {
  const assignmentsQuery = useClientAssignments(role, clientId);
  const routinesQuery = useAssignableRoutines(role);

  if (assignmentsQuery.isError) {
    return (
      <ErrorState
        title={t.loadErrorTitle}
        description={t.loadErrorDescription}
        onRetry={() => void assignmentsQuery.refetch()}
        isRetrying={assignmentsQuery.isFetching}
      />
    );
  }
  if (assignmentsQuery.data === undefined || routinesQuery.isPending) {
    return <LoadingState message={t.loading} />;
  }
  if (assignmentsQuery.data.length === 0) {
    return <EmptyState title={t.emptyTitle} description={t.emptyDescription} />;
  }

  const rows = withRoutines(assignmentsQuery.data, routinesQuery.data ?? []);
  return (
    <section className={styles.content}>
      {routinesQuery.isError && <Alert variant="info">{t.routinesLoadError}</Alert>}
      <AssignmentCardList assignments={rows} />
    </section>
  );
}

/**
 * Confirmation after assigning.
 *
 * @remarks
 * The backend only lists assignments that already started, so a future start
 * date gets its own message: otherwise the new row would seem to be missing.
 *
 * @param input - Request that was saved.
 */
function createdMessage(input: AssignmentInput): string {
  return input.startDate > todayIsoDate()
    ? t.createdScheduled(formatDate(input.startDate))
    : t.created;
}

/** Props of the routine assignment screen. */
export interface RoutineAssignmentViewProps {
  /** Staff role of the session: trainers only see their authorized programs. */
  role: StaffRole;
}

/**
 * Screen where trainers and administrators assign routines to clients (RF-28, E8-03, #204).
 *
 * @remarks
 * The backend only lists assignments per client, so the screen works around
 * one client at a time, like the enrollment screen: the first client is
 * selected on arrival and the picker changes it. Assigning refreshes the list
 * through the hooks' cache invalidation.
 *
 * @param props - Screen properties.
 */
export function RoutineAssignmentView({ role }: RoutineAssignmentViewProps) {
  const optionsQuery = useAssignmentOptions(role);
  const [chosenClientId, setChosenClientId] = useState<string>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>();

  const clients = optionsQuery.data?.clients ?? [];
  const client = clients.find((option) => option.id === chosenClientId) ?? clients[0];

  /** Shows another client's assignments and clears the previous confirmation. */
  function changeClient(clientId: string) {
    setSuccessMessage(undefined);
    setChosenClientId(clientId);
  }

  /** Opens the dialog and clears the previous confirmation. */
  function openDialog() {
    setSuccessMessage(undefined);
    setIsDialogOpen(true);
  }

  /** Closes the dialog and confirms the assignment. */
  function handleSaved(input: AssignmentInput) {
    setIsDialogOpen(false);
    setSuccessMessage(createdMessage(input));
  }

  /** Chooses what the client area shows: error, loading, no clients, or card and list. */
  function renderClientArea() {
    if (optionsQuery.isError) {
      return (
        <ErrorState
          title={t.clientsErrorTitle}
          onRetry={() => void optionsQuery.refetch()}
          isRetrying={optionsQuery.isFetching}
        />
      );
    }
    if (optionsQuery.data === undefined) return <LoadingState message={t.clientsLoading} />;
    if (client === undefined) {
      return (
        <EmptyState
          title={t.noClientsTitle}
          description={role === 'trainer' ? t.noClientsDescriptionTrainer : t.noClientsDescription}
        />
      );
    }
    return (
      <>
        <ClientCard
          role={role}
          clients={clients}
          client={client}
          onChange={changeClient}
          onAssign={openDialog}
        />
        {successMessage !== undefined && (
          <Alert variant="success" onDismiss={() => setSuccessMessage(undefined)}>
            {successMessage}
          </Alert>
        )}
        <ClientAssignments role={role} clientId={client.id} />
        <AssignRoutineDialog
          role={role}
          isOpen={isDialogOpen}
          client={client}
          onClose={() => setIsDialogOpen(false)}
          onSaved={handleSaved}
        />
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>

      {renderClientArea()}
    </main>
  );
}
