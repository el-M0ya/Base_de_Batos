import { useState } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { Modal } from '../../shared/components/feedback/Modal';
import { ROUTINE_STATUS_LOOK } from '../../shared/components/badges/routineStatusLook';
import { SummaryCard, SummaryCards } from '../../shared/components/dashboard/SummaryCards';
import { TextArea } from '../../shared/components/forms/TextArea';
import { messages } from '../../shared/i18n/messages';
import type { RoutineDecision, RoutineSummary } from '../../shared/types/routine';
import { RoutineReviewCardList } from './RoutineReviewCardList';
import styles from './RoutineReviewView.module.css';

const t = messages.routineReview;

/** Props for the routine review screen. */
export interface RoutineReviewViewProps {
  /** Routines waiting for a decision. */
  routines: RoutineSummary[];
  /** Names of the trainers who created the routines. */
  creatorNames: ReadonlyMap<number, string>;
  /** Whether the pending-routine query is loading. */
  isLoading: boolean;
  /** Whether the pending-routine query failed. */
  hasLoadError: boolean;
  /** Whether the current user can validate routines. */
  canValidate: boolean;
  /** Routine currently selected for a decision. */
  selectedRoutine: { id: number; status: string } | null;
  /** Opens the decision modal for one routine. */
  onReview: (routine: RoutineSummary) => void;
  /** Closes the decision modal. */
  onCloseDecision: () => void;
  /** Submits the chosen decision. */
  onSubmitDecision: (decision: RoutineDecision, observations: string) => void;
  /** Whether a review or replacement request is in flight. */
  isSubmitting: boolean;
  /** Error from the review or replacement mutation. */
  backendError: Error | null;
}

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
export function RoutineReviewView({
  routines,
  creatorNames,
  isLoading,
  hasLoadError,
  canValidate,
  selectedRoutine,
  onReview,
  onCloseDecision,
  onSubmitDecision,
  isSubmitting,
  backendError,
}: RoutineReviewViewProps) {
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

      {hasLoadError && <Alert>{t.loadError}</Alert>}

      {!canValidate && <Alert>{t.errors.forbidden}</Alert>}

      {/* Same cards as Ajustes, colored and iconed like the status badges of this screen. */}
      <SummaryCards label={t.kpi.label}>
        <SummaryCard
          label={t.kpi.pending}
          value={routines.length}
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

      <RoutineReviewCardList
        routines={routines}
        creatorNames={creatorNames}
        isLoading={isLoading}
        canValidate={canValidate}
        onReview={onReview}
      />

      <DecisionModal
        isOpen={selectedRoutine !== null}
        onClose={onCloseDecision}
        routine={selectedRoutine}
        onSubmit={onSubmitDecision}
        isSubmitting={isSubmitting}
        backendError={backendError}
      />
    </section>
  );
}
