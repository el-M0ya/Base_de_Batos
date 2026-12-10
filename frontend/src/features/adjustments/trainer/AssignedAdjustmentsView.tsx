import { useState } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import { AdjustmentDetailDialog } from '../components/AdjustmentDetailDialog';
import { AdjustmentRequestTable } from '../components/AdjustmentRequestTable';
import { AdjustmentResolutionDialog } from './AdjustmentResolutionDialog';
import { AdjustmentSummary } from '../components/AdjustmentSummary';
import { isOpenAdjustmentStatus, type AdjustmentRequest } from '../api/types';
import { useTrainerAdjustments } from '../api/useAdjustments';
import styles from '../components/AdjustmentsView.module.css';

const t = messages.adjustments.trainer;

/** Props of the trainer adjustments screen. */
export interface AssignedAdjustmentsViewProps {
  /** Authenticated trainer. */
  trainerId: string;
}

/**
 * Trainer screen: the requests a client addressed to this trainer (RF-34).
 *
 * @remarks
 * The API returns only the trainer's own requests. The resolve button is
 * also limited to open requests whose selected trainer is this one; the
 * backend enforces the same rule, so the button is a convenience, not the
 * security check.
 *
 * @param props - Screen properties.
 */
export function AssignedAdjustmentsView({ trainerId }: AssignedAdjustmentsViewProps) {
  const requestsQuery = useTrainerAdjustments(trainerId);
  const [resolvingRequest, setResolvingRequest] = useState<AdjustmentRequest>();
  const [viewingRequest, setViewingRequest] = useState<AdjustmentRequest>();
  const [successMessage, setSuccessMessage] = useState<string>();

  /** Only the selected trainer can resolve, and only while the request is open. */
  function canResolve(request: AdjustmentRequest) {
    return request.trainerId === trainerId && isOpenAdjustmentStatus(request.status);
  }

  /** Opens the resolution dialog and clears the previous confirmation. */
  function openResolution(request: AdjustmentRequest) {
    setSuccessMessage(undefined);
    setResolvingRequest(request);
  }

  /** Closes the dialog and confirms the result was saved. */
  function handleResolved() {
    setResolvingRequest(undefined);
    setSuccessMessage(t.resolved);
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
            perspective="trainer"
            onView={setViewingRequest}
            onResolve={openResolution}
            canResolve={canResolve}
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
      </header>

      {successMessage !== undefined && (
        <Alert variant="success" onDismiss={() => setSuccessMessage(undefined)}>
          {successMessage}
        </Alert>
      )}

      {renderRequests()}

      <AdjustmentResolutionDialog
        request={resolvingRequest}
        trainerId={trainerId}
        onClose={() => setResolvingRequest(undefined)}
        onResolved={handleResolved}
      />
      <AdjustmentDetailDialog
        request={viewingRequest}
        perspective="trainer"
        onClose={() => setViewingRequest(undefined)}
      />
    </main>
  );
}
