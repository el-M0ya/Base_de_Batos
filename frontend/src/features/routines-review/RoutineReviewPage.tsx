import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { useAuthorizedRoutinePrograms } from '../../shared/hooks/useAuthorizedRoutinePrograms';
import type { RoutineDecision, RoutineSummary } from '../../shared/types/routine';
import { usePendingReviews, useReplaceRoutine, useReviewRoutine } from './api/useRoutineReview';
import { RoutineReviewView } from './RoutineReviewView';

/** Coordinates routine review data and actions for the presentational view. */
export function RoutineReviewPage() {
  const { user } = useAuth();
  const canValidate = user?.capabilities.can_validate === true;
  const pendingQuery = usePendingReviews();
  const routines = pendingQuery.data ?? [];
  const creatorNames = useAccountNames(routines.map((routine) => routine.idTrainerCreator));
  const programsQuery = useAuthorizedRoutinePrograms();
  const programNames = new Map(
    (programsQuery.data ?? []).map((program) => [program.id, program.name]),
  );
  const reviewMutation = useReviewRoutine();
  const replaceMutation = useReplaceRoutine();
  const [counts, setCounts] = useState({ APPROVED: 0, REJECTED: 0, REPLACED: 0 });
  const [reviewed, setReviewed] = useState<number[]>([]);
  const [notice, setNotice] = useState('');
  const [selectedRoutine, setSelectedRoutine] = useState<{
    id: number;
    status: string;
  } | null>(null);

  function handleReview(routine: RoutineSummary) {
    if (!canValidate) return;
    reviewMutation.reset?.();
    setSelectedRoutine({ id: routine.id, status: routine.status });
  }

  async function handleSubmitDecision(decision: RoutineDecision, observations: string) {
    if (selectedRoutine === null) return;
    try {
      await reviewMutation.mutateAsync({
        id: selectedRoutine.id,
        input: { decision, observations },
      });
      const id = selectedRoutine.id;
      setCounts((prev) => ({ ...prev, [decision]: prev[decision] + 1 }));
      setNotice('Dictamen guardado. Para sustituir la rutina, abre «Solicitar nueva generación».');
      setReviewed((prev) => [id, ...prev.filter((n) => n !== id)]);
      setSelectedRoutine(null);
    } catch {
      // Error is surfaced via mutation.error
    }
  }

  return (
    <RoutineReviewView
      counts={counts}
      routines={routines}
      creatorNames={creatorNames}
      programNames={programNames}
      isLoading={pendingQuery.isLoading}
      hasLoadError={pendingQuery.error !== null && pendingQuery.error !== undefined}
      canValidate={canValidate}
      selectedRoutine={selectedRoutine}
      onReview={handleReview}
      onCloseDecision={() => setSelectedRoutine(null)}
      onSubmitDecision={handleSubmitDecision}
      isSubmitting={reviewMutation.isPending || replaceMutation.isPending}
      backendError={reviewMutation.error ?? null}
    >
      {notice && <p role="status">{notice}</p>}
      {canValidate && reviewed.length > 0 && (
        <details>
          <summary>Solicitar nueva generación</summary>
          <form
            key={reviewed.join(',')}
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const id = Number(data.get('source'));
              const strength = Number(data.get('strength')),
                cardio = Number(data.get('cardio'));
              if (strength + cardio > 100) {
                setNotice('Fuerza y cardio no pueden superar el 100 % en conjunto.');
                return;
              }
              setNotice('');
              try {
                const successor = await replaceMutation.mutateAsync({
                  id,
                  input: {
                    strategyName: 'balanced',
                    totalExercises: Number(data.get('total')),
                    targetIntensity: String(data.get('level')),
                    exerciseTypeProportions: {
                      fuerza: strength / 100,
                      cardio: cardio / 100,
                      flexibilidad: (100 - strength - cardio) / 100,
                    },
                  },
                });
                setCounts((prev) => ({ ...prev, REPLACED: prev.REPLACED + 1 }));
                setReviewed((prev) => prev.filter((n) => n !== id));
                setNotice('Se generó la rutina #' + successor.idSuccessorRoutine + '.');
              } catch {
                setNotice(
                  'No se pudo generar la rutina. Comprueba los parámetros y los permisos del programa.',
                );
              }
            }}
          >
            <fieldset disabled={replaceMutation.isPending}>
              <legend>La rutina revisada se marcará como reemplazada.</legend>
              <label>
                Rutina revisada{' '}
                <select name="source">
                  {reviewed.map((n) => (
                    <option key={n} value={n}>
                      #{n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ejercicios <input required type="number" name="total" min={1} defaultValue={6} />
              </label>
              <label>
                Intensidad{' '}
                <select name="level">
                  <option value="bajo">Baja</option>
                  <option value="medio">Media</option>
                  <option value="alto">Alta</option>
                </select>
              </label>
              <label>
                Fuerza (%){' '}
                <input required type="number" name="strength" min={0} max={100} defaultValue={50} />
              </label>
              <label>
                Cardio (%){' '}
                <input required type="number" name="cardio" min={0} max={100} defaultValue={30} />
              </label>
              <p>El porcentaje restante se destina a flexibilidad.</p>
              <button type="submit">Generar sucesora</button>
            </fieldset>
          </form>
        </details>
      )}
    </RoutineReviewView>
  );
}
