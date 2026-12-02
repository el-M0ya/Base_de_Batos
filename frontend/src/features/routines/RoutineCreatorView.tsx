import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { Alert } from '../../shared/components/Alert';
import { Button } from '../../shared/components/Button';
import { messages } from '../../shared/i18n/messages';
import type { RoutineSummary } from '../../shared/types/routine';
import { ROUTINE_STATUS_LABEL } from '../../shared/types/routine';
import { useResubmitRoutine } from '../routines-review/useRoutineReview';
import styles from './RoutineCreatorView.module.css';

const t = messages.routines;
const resubmit = messages.routines.resubmit;

/** Props for the creator routines view. */
export interface RoutineCreatorViewProps {
  /** Routines to display (already filtered for the creator). */
  routines: RoutineSummary[];
  /** Whether the list is being loaded. */
  loading: boolean;
  /** Error message if loading failed. */
  error: Error | null;
}

/** Coordinates the creator's routine list and resubmission flow. */
export function RoutineCreatorView({
  routines,
  loading,
  error,
}: RoutineCreatorViewProps) {
  const { user } = useAuth();
  const resubmitMutation = useResubmitRoutine();

  const [selectedForResubmit, setSelectedForResubmit] = useState<number | null>(null);

  const isCreator = user?.role === 'trainer';

  const creatorRoutines = routines.filter(
    (routine) => isCreator && String(routine.idTrainerCreator) === String(user?.id),
  );

  function handleResubmit(id: number) {
    setSelectedForResubmit(id);
  }

  async function handleConfirmResubmit(id: number) {
    try {
      await resubmitMutation.mutateAsync({
        id,
        input: { id, observations: '' },
      });
      setSelectedForResubmit(null);
    } catch {
      // Error is surfaced via mutation.error
    }
  }

  if (loading) return <Alert>{messages.states.loading}</Alert>;
  if (error !== null) return <Alert>{error.message}</Alert>;

  if (!isCreator) {
    return (
      <section className={styles.view} aria-labelledby="routine-creator-title">
        <h1 id="routine-creator-title">{t.title}</h1>
        <Alert>{messages.auth.notAuthorized}</Alert>
      </section>
    );
  }

  return (
    <section className={styles.view} aria-labelledby="routine-creator-title">
      <div className={styles.header}>
        <h1 id="routine-creator-title">{t.title}</h1>
        <p>{t.subtitle}</p>
      </div>

      {creatorRoutines.length === 0 && (
        <div className={styles.empty}>
          No hay rutinas creadas por ti pendientes de revisión.
        </div>
      )}

      <table className={styles.table}>
        <thead>
          <tr>
            <th>ID</th>
            <th>{t.table.creator}</th>
            <th>{t.table.creationDate}</th>
            <th>{t.table.status}</th>
            <th className={styles.actionsTh}>{messages.dataTable.actions}</th>
          </tr>
        </thead>
        <tbody>
          {creatorRoutines.map((routine) => (
            <tr key={routine.id} className={styles.row}>
              <td>#{routine.id}</td>
              <td>Rutina #{routine.id}</td>
              <td>{routine.creationDate}</td>
              <td>
                <span className={routine.status === 'REJECTED' ? styles.badgeRejected : routine.status === 'PENDING_REVIEW' ? styles.badgePending : styles.badgeApproved}>
                  {ROUTINE_STATUS_LABEL[routine.status]}
                </span>
              </td>
              <td className={styles.actionsTd}>
                {routine.status === 'REJECTED' && selectedForResubmit === null && (
                  <Button
                    variant="primary"
                    onClick={() => handleResubmit(routine.id)}
                  >
                    {resubmit.button}
                  </Button>
                )}
                {selectedForResubmit === routine.id && (
                  <div className={styles.resubmitConfirm}>
                    <Button
                      variant="primary"
                      onClick={() => handleConfirmResubmit(routine.id)}
                      disabled={resubmitMutation.isPending}
                    >
                      {resubmit.confirm}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setSelectedForResubmit(null)}
                    >
                      {messages.common.cancel}
                    </Button>
                  </div>
                )}
                {resubmitMutation.error !== null && (
                  <span className={styles.errorText}>
                    {resubmitMutation.error.message}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {resubmitMutation.isPending && (
        <div className={styles.loading}>
          {messages.states.loading}
        </div>
      )}
    </section>
  );
}
