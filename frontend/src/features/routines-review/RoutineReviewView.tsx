import { Alert } from '../../shared/components/feedback/Alert';
import { ROUTINE_STATUS_LOOK } from '../../shared/components/badges/routineStatusLook';
import { SummaryCard, SummaryCards } from '../../shared/components/dashboard/SummaryCards';
import { messages } from '../../shared/i18n/messages';
import type { RoutineDecision, RoutineSummary } from '../../shared/types/routine';
import { RoutineReviewCardList } from './RoutineReviewCardList';
import { DecisionModal } from './DecisionModal';
import { routineReviewErrorMessage } from './routineReviewErrorMessage';
import styles from './RoutineReviewView.module.css';

const t = messages.routineReview;

/** Props for the routine review screen. */
export interface RoutineReviewViewProps {
  /** Routines waiting for a decision. */
  children?: React.ReactNode;
  counts?: Record<'APPROVED' | 'REJECTED' | 'REPLACED', number>;
  routines: RoutineSummary[];
  /** Names of the trainers who created the routines. */
  creatorNames: ReadonlyMap<number, string>;
  /** Names of the programs the routines belong to. */
  programNames: ReadonlyMap<number, string>;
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

/** Coordinates the review list, decision modal, and replacement flow. */
export function RoutineReviewView({
  routines,
  creatorNames,
  programNames,
  isLoading,
  children,
  counts = { APPROVED: 0, REJECTED: 0, REPLACED: 0 },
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
      <p>Pendientes actuales y acciones realizadas desde que abriste esta pantalla.</p>
      <SummaryCards label={t.kpi.label}>
        <SummaryCard
          label={t.kpi.pending}
          value={routines.length}
          {...ROUTINE_STATUS_LOOK.PENDING_REVIEW}
        />
        <SummaryCard
          label={t.kpi.approved}
          value={counts.APPROVED}
          {...ROUTINE_STATUS_LOOK.APPROVED}
        />
        <SummaryCard
          label={t.kpi.rejected}
          value={counts.REJECTED}
          {...ROUTINE_STATUS_LOOK.REJECTED}
        />
        <SummaryCard
          label={t.kpi.replacement}
          value={counts.REPLACED}
          {...ROUTINE_STATUS_LOOK.REPLACED}
        />
      </SummaryCards>

      {children}
      <h2 className={styles.sectionTitle}>{t.list.title}</h2>
      <p className={styles.sectionSubtitle}>{t.list.subtitle}</p>

      <RoutineReviewCardList
        routines={routines}
        creatorNames={creatorNames}
        programNames={programNames}
        isLoading={isLoading}
        canValidate={canValidate}
        onReview={onReview}
      />

      <DecisionModal
        key={selectedRoutine?.id ?? 'closed'}
        isOpen={selectedRoutine !== null}
        onClose={onCloseDecision}
        routine={selectedRoutine}
        onSubmit={onSubmitDecision}
        isSubmitting={isSubmitting}
        errorMessage={backendError === null ? null : routineReviewErrorMessage(backendError)}
      />
    </section>
  );
}
