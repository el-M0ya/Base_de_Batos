import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentDetailDialog } from '../components/AdjustmentDetailDialog';
import { AdjustmentRequestDialog } from './AdjustmentRequestDialog';
import { AdjustmentRequestTable } from '../components/AdjustmentRequestTable';
import { AdjustmentSummary } from '../components/AdjustmentSummary';
import { routinesWithOpenRequest, type AdjustmentRequest } from '../api/types';
import { useClientAdjustments } from '../api/useAdjustments';
import styles from '../components/AdjustmentsView.module.css';

const t = messages.adjustments.client;

/** Props of the client adjustments screen. */
export interface ClientAdjustmentsViewProps {
  /** Authenticated client. */
  clientId: string;
}

/**
 * Client screen: request routine adjustments and follow their status (RF-32 to RF-34).
 *
 * @remarks
 * Shows the summary cards and the history table; "Ver detalle" opens the
 * reason and result of a request. Rule R12 is explained where it matters:
 * the routines with an open request are computed from the history and passed
 * to the dialog, so the form warns as soon as the client picks one.
 *
 * @param props - Screen properties.
 */
export function ClientAdjustmentsView({ clientId }: ClientAdjustmentsViewProps) {
  const requestsQuery = useClientAdjustments(clientId);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string>();
  const [viewingRequest, setViewingRequest] = useState<AdjustmentRequest>();

  const openRoutineIds = useMemo(
    () => routinesWithOpenRequest(requestsQuery.data ?? []),
    [requestsQuery.data],
  );

  /** Opens the dialog and clears the previous confirmation. */
  function openDialog() {
    setSuccessMessage(undefined);
    setIsDialogOpen(true);
  }

  /** Closes the dialog and confirms who will handle the new request. */
  function handleCreated(request: AdjustmentRequest) {
    setIsDialogOpen(false);
    setSuccessMessage(t.created(request.trainerName));
  }

  /** Chooses what the list area shows: error, loading, empty state or data. */
  function renderRequests() {
    if (requestsQuery.isError) {
      return (
        <ErrorState
          title={messages.adjustments.loadError}
          onRetry={() => void requestsQuery.refetch()}
          isRetrying={requestsQuery.isFetching}
        />
      );
    }
    if (requestsQuery.data === undefined) return <LoadingState />;
    if (requestsQuery.data.length === 0) {
      return <EmptyState title={t.emptyTitle} description={t.emptyDescription} />;
    }
    return (
      <>
        <AdjustmentSummary requests={requestsQuery.data} />
        <section className={styles.content} aria-label={t.listLabel}>
          <AdjustmentRequestTable
            requests={requestsQuery.data}
            ariaLabel={t.tableLabel}
            perspective="client"
            onView={setViewingRequest}
          />
        </section>
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
        <Button icon={<Plus size={18} aria-hidden="true" />} onClick={openDialog}>
          {t.createButton}
        </Button>
      </header>

      {successMessage !== undefined && (
        <Alert variant="success" onDismiss={() => setSuccessMessage(undefined)}>
          {successMessage}
        </Alert>
      )}

      {renderRequests()}

      <AdjustmentRequestDialog
        isOpen={isDialogOpen}
        clientId={clientId}
        openRoutineIds={openRoutineIds}
        onClose={() => setIsDialogOpen(false)}
        onCreated={handleCreated}
      />
      <AdjustmentDetailDialog
        request={viewingRequest}
        perspective="client"
        onClose={() => setViewingRequest(undefined)}
      />
    </main>
  );
}
