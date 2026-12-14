import { useState } from 'react';
import { Alert } from '../../shared/components/feedback/Alert';
import { Button } from '../../shared/components/forms/Button';
import { Modal } from '../../shared/components/feedback/Modal';
import { TextArea } from '../../shared/components/forms/TextArea';
import { messages } from '../../shared/i18n/messages';
import type { RoutineDecision } from '../../shared/types/routine';
import { canSubmitDecision, isRejectionDecision } from './decisionRules';
import styles from './DecisionModal.module.css';

const t = messages.routineReview;

/** Props for the review decision modal. */
export interface DecisionModalProps {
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
export function DecisionModal({
  isOpen,
  onClose,
  routine,
  onSubmit,
  isSubmitting,
  backendError,
}: DecisionModalProps) {
  const [decision, setDecision] = useState<RoutineDecision>('APPROVED');
  const [observations, setObservations] = useState('');

  const isRejection = isRejectionDecision(decision);
  const observationsRequired = isRejection;
  const hasObservations = observations.trim().length > 0;
  const canSubmit = canSubmitDecision(observationsRequired, hasObservations);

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
