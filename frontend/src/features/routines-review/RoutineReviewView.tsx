import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { Modal } from '../../shared/components/feedback/Modal';
import { RoutineStatusBadge } from '../../shared/components/badges/RoutineStatusBadge';
import { ROUTINE_STATUS_LOOK } from '../../shared/components/badges/routineStatusLook';
import { SummaryCard, SummaryCards } from '../../shared/components/dashboard/SummaryCards';
import { TextArea } from '../../shared/components/forms/TextArea';
import { messages } from '../../shared/i18n/messages';
import type { RoutineDecision } from '../../shared/types/routine';
import { usePendingReviews, useReplaceRoutine, useReviewRoutine } from './api/useRoutineReview';
import styles from './RoutineReviewView.module.css';

const t = messages.routineReview;
const dataTableMessages = messages.dataTable;

/** Props for the review decision modal. */
interface DecisionModalProps {
  /** Whether the modal is open. */
  isOpen: boolean;
  /** Request to close the modal. */
  onClose: () => void;
  /** Routine being reviewed. */
  routine: { id: number; status: string } | null;
  /** Called when a decision is submitted. */
  onSubmit: (decision: RoutineDecision, observations: string) => void;
  /** Whether a submission is in flight. */
  isSubmitting: boolean;
  /** Backend error, if any. */
  backendError: Error | null;
}

/** Modal where the reviewer approves, rejects, or requests a new generation. */
function DecisionModal({
  isOpen,
  onClose,
  routine,
  onSubmit,
  isSubmitting,
  backendError,
}: DecisionModalProps) {
  const [decision, setDecision] = useState<RoutineDecision>('APPROVED');
  const [observations, setObservations] = useState('');

  const isRejection = decision === 'REJECTED';
  const observationsRequired = isRejection;
  const hasObservations = observations.trim().length > 0;
  const canSubmit = !observationsRequired || hasObservations;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t.decision.title}>
      <div className={styles.modalContent}>
        <div className={styles.decisionGroup}>
          <span className={styles.label}>{t.decision.resolution}</span>
          <div className={styles.decisionButtons}>
            <Button
              variant={decision === 'APPROVED' ? 'primary' : 'ghost'}
              onClick={() => setDecision('APPROVED')}
            >
              {t.decision.approve}
            </Button>
            <Button
              variant={decision === 'REJECTED' ? 'primary' : 'ghost'}
              onClick={() => setDecision('REJECTED')}
            >
              {t.decision.replace}
            </Button>
          </div>
        </div>

        {isRejection && (
          <div className={styles.observationsGroup}>
            <div className={styles.observationsHeader}>
              <label className={styles.observationsLabel}>{t.decision.observationsLabel}</label>
              <span className={styles.required}>{t.decision.observationsRequired}</span>
            </div>
            <TextArea
              label={t.decision.observationsLabel}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder={t.decision.observationsHint}
              rows={4}
              error={
                observationsRequired && !hasObservations ? t.decision.validationError : undefined
              }
            />
          </div>
        )}

        <div className={styles.actions}>
          <Button variant="ghost" onClick={onClose}>
            {messages.common.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (routine === null) return;
              onSubmit(decision, observations);
            }}
            disabled={isSubmitting || !canSubmit}
          >
            {t.decision.submit}
          </Button>
        </div>

        {backendError !== null && <Alert>{backendError.message}</Alert>}
      </div>
    </Modal>
  );
}

/** Coordinates the review list, decision modal, and replacement flow. */
export function RoutineReviewView() {
  const { user } = useAuth();

  const canValidate = user?.capabilities.can_validate === true;

  const pendingQuery = usePendingReviews();
  const reviewMutation = useReviewRoutine();
  const replaceMutation = useReplaceRoutine();

  const [selectedRoutine, setSelectedRoutine] = useState<{
    id: number;
    status: string;
  } | null>(null);

  const pending = pendingQuery.data ?? [];

  function handleReview(routine: { id: number; status: string }) {
    if (!canValidate) return;
    setSelectedRoutine(routine);
  }

  async function handleSubmitDecision(decision: RoutineDecision, observations: string) {
    if (selectedRoutine === null) return;
    try {
      await reviewMutation.mutateAsync({
        id: selectedRoutine.id,
        input: { decision, observations },
      });
      setSelectedRoutine(null);
    } catch {
      // Error is surfaced via mutation.error
    }
  }

  return (
    <section className={styles.view} aria-labelledby="routine-review-title">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 id="routine-review-title" className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
      </div>

      {pendingQuery.error !== null && pendingQuery.error !== undefined && (
        <Alert>{pendingQuery.error.message || t.errors.serverError}</Alert>
      )}

      {!canValidate && <Alert>{t.errors.forbidden}</Alert>}

      {/* Same cards as Ajustes, colored and iconed like the status badges of this screen. */}
      <SummaryCards label={t.kpi.label}>
        <SummaryCard
          label={t.kpi.pending}
          value={pending.length}
          {...ROUTINE_STATUS_LOOK.PENDING_REVIEW}
        />
        <SummaryCard
          label={t.kpi.approved}
          value={messages.common.emptyValue}
          {...ROUTINE_STATUS_LOOK.APPROVED}
        />
        <SummaryCard
          label={t.kpi.rejected}
          value={messages.common.emptyValue}
          {...ROUTINE_STATUS_LOOK.REJECTED}
        />
        <SummaryCard
          label={t.kpi.replacement}
          value={messages.common.emptyValue}
          {...ROUTINE_STATUS_LOOK.REPLACED}
        />
      </SummaryCards>

      <h2 className={styles.sectionTitle}>{t.list.title}</h2>
      <p className={styles.sectionSubtitle}>{t.list.subtitle}</p>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>{t.list.columns.id}</th>
            <th>{t.list.columns.name}</th>
            <th>{t.list.columns.creator}</th>
            <th>{t.list.columns.decision}</th>
            <th>{t.list.columns.date}</th>
            <th>{t.list.columns.reviewer}</th>
            <th className={styles.actionsTh}>{dataTableMessages.actions}</th>
          </tr>
        </thead>
        <tbody>
          {pending.map((routine) => (
            <tr key={routine.id} className={styles.row}>
              <td>#{routine.id}</td>
              <td>Rutina #{routine.id}</td>
              <td>Entrenador #{routine.idTrainerCreator}</td>
              <td>
                {/* Same status look as Rutinas and the assignment screen. */}
                <RoutineStatusBadge status={routine.status} />
              </td>
              <td>
                <span className={styles.date}>{routine.creationDate}</span>
              </td>
              <td>&mdash;</td>
              <td className={styles.actionsTd}>
                <Button
                  variant="primary"
                  onClick={() => handleReview(routine)}
                  disabled={!canValidate}
                >
                  {t.list.auditRoutine}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {pending.length === 0 && pendingQuery.isLoading === false && (
        <div className={styles.empty}>No hay rutinas pendientes de revisión.</div>
      )}

      <DecisionModal
        isOpen={selectedRoutine !== null}
        onClose={() => setSelectedRoutine(null)}
        routine={selectedRoutine}
        onSubmit={handleSubmitDecision}
        isSubmitting={reviewMutation.isPending || replaceMutation.isPending}
        backendError={reviewMutation.error ?? replaceMutation.error ?? null}
      />
    </section>
  );
}
