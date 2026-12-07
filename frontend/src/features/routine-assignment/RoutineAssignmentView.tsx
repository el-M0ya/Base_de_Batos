import { useState } from 'react';
import { Alert } from '../../shared/components/Alert';
import { ClientPicker } from '../../shared/components/ClientPicker';
import { EmptyState } from '../../shared/components/EmptyState';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { PHONE_MEDIA_QUERY, useMediaQuery } from '../../shared/hooks/useMediaQuery';
import { messages } from '../../shared/i18n/messages';
import type { PersonOption } from '../../shared/types/users';
import { withRoutines } from './api/types';
import {
  useAssignableRoutines,
  useAssignmentOptions,
  useClientAssignments,
  useClientPrograms,
} from './api/useRoutineAssignment';
import { AssignmentCardList } from './AssignmentCardList';
import { AssignmentTable } from './AssignmentTable';
import { EnrolledPrograms } from './EnrolledPrograms';
import styles from './RoutineAssignmentView.module.css';

const t = messages.routineAssignment;

/** Props of the client card. */
interface ClientCardProps {
  /** Active clients to choose from. */
  clients: readonly PersonOption[];
  /** Client the screen shows. */
  client: PersonOption;
  /** Called with the newly chosen client. */
  onChange: (clientId: string) => void;
}

/**
 * Client picker with the client's enrolled programs below it.
 *
 * @remarks
 * A separate component so the programs query only runs once a client exists.
 *
 * @param props - Card properties.
 */
function ClientCard({ clients, client, onChange }: ClientCardProps) {
  const programsQuery = useClientPrograms(client.id);
  return (
    <ClientPicker clients={clients} clientId={client.id} onChange={onChange}>
      <EnrolledPrograms programs={programsQuery.data} isError={programsQuery.isError} />
    </ClientPicker>
  );
}

/** Props of the assignment list of one client. */
interface ClientAssignmentsProps {
  /** Client whose assignments are listed. */
  clientId: string;
}

/**
 * Active assignments of the selected client: error, loading, empty state, or
 * the table (cards on phones).
 *
 * @remarks
 * Rows show the program and status of their routine, joined from the routine
 * list. If only that list fails (in real mode `GET /routines` does not exist
 * yet), the assignments are still shown, without those two values.
 *
 * @param props - List properties.
 */
function ClientAssignments({ clientId }: ClientAssignmentsProps) {
  const assignmentsQuery = useClientAssignments(clientId);
  const routinesQuery = useAssignableRoutines();
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);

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
    <section className={styles.content} aria-label={t.listLabel}>
      {routinesQuery.isError && <Alert variant="info">{t.routinesLoadError}</Alert>}
      {isPhone ? <AssignmentCardList assignments={rows} /> : <AssignmentTable assignments={rows} />}
    </section>
  );
}

/**
 * Administrator screen to assign routines to clients (RF-28, E8-03).
 *
 * @remarks
 * The backend only lists assignments per client, so the screen works around
 * one client at a time, like the enrollment screen: the first client is
 * selected on arrival and the picker changes it.
 */
export function RoutineAssignmentView() {
  const optionsQuery = useAssignmentOptions();
  const [chosenClientId, setChosenClientId] = useState<string>();

  const clients = optionsQuery.data?.clients ?? [];
  const client = clients.find((option) => option.id === chosenClientId) ?? clients[0];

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
      return <EmptyState title={t.noClientsTitle} description={t.noClientsDescription} />;
    }
    return (
      <>
        <ClientCard clients={clients} client={client} onChange={setChosenClientId} />
        <ClientAssignments clientId={client.id} />
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.eyebrow}>{messages.common.adminEyebrow}</p>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>

      {renderClientArea()}
    </main>
  );
}
