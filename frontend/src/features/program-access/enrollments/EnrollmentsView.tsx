import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { ClientPicker } from '../../../shared/components/forms/ClientPicker';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import type { StaffRole } from '../../../shared/types/roles';
import { useClientEnrollments, useEnrollmentOptions } from '../api/useProgramAccess';
import styles from '../components/ProgramAccessView.module.css';
import { EnrollmentCardList } from './EnrollmentCardList';
import { EnrollmentDialog } from './EnrollmentDialog';

const t = messages.programAccess.enrollments;

/** Props of the enrollment list of one client. */
interface ClientEnrollmentsProps {
  /** Staff role of the session. */
  role: StaffRole;
  /** Client whose enrollments are listed. */
  clientId: string;
}

/**
 * Enrollments of the selected client: error, loading, empty state, or the
 * cards.
 *
 * @remarks
 * A separate component so its query only runs once a client is chosen.
 */
function ClientEnrollments({ role, clientId }: ClientEnrollmentsProps) {
  const enrollmentsQuery = useClientEnrollments(role, clientId);

  if (enrollmentsQuery.isError) {
    return (
      <ErrorState
        title={t.loadErrorTitle}
        description={t.loadErrorDescription}
        onRetry={() => void enrollmentsQuery.refetch()}
        isRetrying={enrollmentsQuery.isFetching}
      />
    );
  }
  if (enrollmentsQuery.data === undefined) return <LoadingState message={t.loading} />;
  if (enrollmentsQuery.data.length === 0) {
    return <EmptyState title={t.emptyTitle} description={t.emptyDescription} />;
  }
  return <EnrollmentCardList enrollments={enrollmentsQuery.data} />;
}

/** Props of the enrollment screen. */
export interface EnrollmentsViewProps {
  /** Staff role of the session: trainers only enroll in their authorized programs. */
  role: StaffRole;
}

/**
 * Screen where trainers and administrators enroll clients (RF-17, E5-05, #204).
 *
 * @remarks
 * The backend only lists enrollments per client (there is no "list all"
 * endpoint), so the screen works around one client at a time: the first
 * client is selected on arrival, as in the prototype, and the picker changes
 * it. Enrolling refreshes the list through the hooks' cache invalidation.
 *
 * @param props - Screen properties.
 */
export function EnrollmentsView({ role }: EnrollmentsViewProps) {
  const optionsQuery = useEnrollmentOptions(role);
  const [chosenClientId, setChosenClientId] = useState<string>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>();

  const clients = optionsQuery.data?.clients ?? [];
  const client = clients.find((option) => option.id === chosenClientId) ?? clients[0];

  /** Shows another client's enrollments and clears the previous confirmation. */
  function changeClient(clientId: string) {
    setSuccessMessage(undefined);
    setChosenClientId(clientId);
  }

  /** Opens the dialog and clears the previous confirmation. */
  function openDialog() {
    setSuccessMessage(undefined);
    setIsDialogOpen(true);
  }

  /** Closes the dialog and confirms the enrollment. */
  function handleSaved() {
    setIsDialogOpen(false);
    setSuccessMessage(t.created);
  }

  /** Chooses what the client area shows: error, loading, no clients, or picker and list. */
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
        <ClientPicker clients={clients} clientId={client.id} onChange={changeClient} />
        <ClientEnrollments role={role} clientId={client.id} />
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
        <Button
          icon={<Plus size={18} aria-hidden="true" />}
          onClick={openDialog}
          disabled={client === undefined}
        >
          {t.createButton}
        </Button>
      </header>

      {successMessage !== undefined && (
        <Alert variant="success" onDismiss={() => setSuccessMessage(undefined)}>
          {successMessage}
        </Alert>
      )}

      {renderClientArea()}

      {client !== undefined && (
        <EnrollmentDialog
          role={role}
          isOpen={isDialogOpen}
          client={client}
          onClose={() => setIsDialogOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </main>
  );
}
