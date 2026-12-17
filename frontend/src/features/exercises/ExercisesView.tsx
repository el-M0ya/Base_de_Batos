import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { Alert } from '../../shared/components/feedback/Alert';
import { ExportPdfButton } from '../../shared/components/actions/ExportPdfButton';
import { Button } from '../../shared/components/forms/Button';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { buildPdfTable } from '../../shared/export/buildPdfTable';
import type { PdfExportOptions } from '../../shared/export/exportToPdf';
import { Modal } from '../../shared/components/feedback/Modal';
import { ConfirmModal } from '../../shared/components/feedback/ConfirmModal';
import { ExerciseCreateForm } from './ExerciseCreateForm';
import { ExerciseForm } from './ExerciseForm';
import { ExerciseUpdateForm } from './ExerciseUpdateForm';
import { ExerciseCardList } from './ExerciseCardList';
import { exerciseColumns } from './exerciseColumns';
import { exerciseErrorMessage } from './api/exerciseErrorMessage';
import {
  useCreateExercise,
  useDeleteExercise,
  useExercises,
  useUpdateExercise,
  useUpdateExerciseClassification,
} from '../../shared/hooks/useExercises';
import type {
  Exercise,
  ExerciseClassificationInput,
  ExerciseCreateInput,
  ExerciseUpdateInput,
} from '../../shared/types/exercise';
import { messages } from '../../shared/i18n/messages';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';
import styles from './ExercisesView.module.css';

const t = messages.exercises;

function isExerciseOwner(exercise: Exercise, user: ReturnType<typeof useAuth>['user']) {
  return user?.role === 'trainer' && String(exercise.trainerId) === String(user.id);
}

/**
 * Coordinates the exercise cards, the "Nuevo ejercicio" and reclassification
 * modals and their mutations.
 *
 * @remarks
 * Only trainers register exercises (RF-11), so only they see "Nuevo
 * ejercicio"; administrators may delete exercises that no routine uses,
 * after a confirmation, and a refusal shows above the cards.
 * The cards and the PDF export share one order (A–Z by name), so the PDF
 * always matches the screen. Creator names come from the shared account name
 * lookup; ids that are not numbers (mock data) simply keep the fallback.
 */
export function ExercisesView() {
  const { user } = useAuth();
  const exercisesQuery = useExercises();
  const updateMutation = useUpdateExerciseClassification();
  const updateExerciseMutation = useUpdateExercise();
  const createMutation = useCreateExercise();
  const deleteMutation = useDeleteExercise();
  const [deletingExercise, setDeletingExercise] = useState<Exercise | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [selectedExerciseForUpdate, setSelectedExerciseForUpdate] = useState<Exercise | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const canCreate = user?.role === 'trainer';

  const exercises = sortAlphabetically(exercisesQuery.data ?? [], (exercise) => exercise.name);
  const creatorNames = useAccountNames(
    exercises.map((exercise) => Number(exercise.trainerId)).filter(Number.isInteger),
  );

  // Called at click time: exports the exercises in the order shown on screen.
  function getExport(): PdfExportOptions {
    return {
      title: t.title,
      fileName: t.pdfFileName,
      table: buildPdfTable(exerciseColumns, exercises),
    };
  }

  function handleReclassify(exercise: Exercise) {
    if (isExerciseOwner(exercise, user)) {
      updateMutation.reset();
      setSelectedExercise(exercise);
    }
  }

  async function handleSubmit(input: ExerciseClassificationInput) {
    if (selectedExercise === null) return;

    try {
      await updateMutation.mutateAsync({ id: selectedExercise.id, input });
      setSelectedExercise(null);
    } catch {
      // The form shows the mutation error and stays open for another try.
    }
  }

  // Closing is ignored while saving, whatever the trigger (✕, Escape or a
  // click outside), so the form is never dismissed halfway through a save.
  function closeForm() {
    if (updateMutation.isPending) return;
    setSelectedExercise(null);
  }

  function handleUpdate(exercise: Exercise) {
    if (isExerciseOwner(exercise, user)) {
      updateExerciseMutation.reset();
      setSelectedExerciseForUpdate(exercise);
    }
  }

  async function handleUpdateSubmit(input: ExerciseUpdateInput) {
    if (selectedExerciseForUpdate === null) return;

    try {
      await updateExerciseMutation.mutateAsync({
        id: selectedExerciseForUpdate.id,
        input,
      });
      setSelectedExerciseForUpdate(null);
    } catch {
      // The form shows the mutation error and stays open for another try.
    }
  }

  function closeUpdateForm() {
    if (updateExerciseMutation.isPending) return;
    setSelectedExerciseForUpdate(null);
  }

  function openCreateForm() {
    createMutation.reset();
    setIsCreating(true);
  }

  async function handleCreate(input: ExerciseCreateInput) {
    try {
      await createMutation.mutateAsync(input);
      setIsCreating(false);
    } catch {
      // The form shows the mutation error and stays open for another try.
    }
  }

  // Same rule as closeForm: never dismissed halfway through a save.
  function closeCreateForm() {
    if (createMutation.isPending) return;
    setIsCreating(false);
  }

  function openDeleteConfirm(exercise: Exercise) {
    setDeleteError(null);
    setDeletingExercise(exercise);
  }

  // The dialog closes either way; a refusal shows above the cards.
  async function handleDelete() {
    if (deletingExercise === null) return;
    try {
      await deleteMutation.mutateAsync(deletingExercise.id);
    } catch (error) {
      setDeleteError(exerciseErrorMessage(error, 'delete'));
    }
    setDeletingExercise(null);
  }

  // Same rule as closeForm: never dismissed halfway through a deletion.
  function closeDeleteConfirm() {
    if (deleteMutation.isPending) return;
    setDeletingExercise(null);
  }

  return (
    <section className={styles.view} aria-labelledby="exercises-title">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 id="exercises-title" className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
        <div className={styles.headerActions}>
          <ExportPdfButton
            getExport={getExport}
            disabled={exercisesQuery.isLoading || exercises.length === 0}
          />
          {canCreate && (
            <Button icon={<Plus size={18} aria-hidden="true" />} onClick={openCreateForm}>
              {t.createButton}
            </Button>
          )}
        </div>
      </div>

      {exercisesQuery.error !== null && exercisesQuery.error !== undefined && (
        <Alert>{exercisesQuery.error.message || t.loadError}</Alert>
      )}
      {deleteError !== null && <Alert onDismiss={() => setDeleteError(null)}>{deleteError}</Alert>}

      <ExerciseCardList
        exercises={exercises}
        isLoading={exercisesQuery.isLoading}
        creatorNames={creatorNames}
        onReclassify={handleReclassify}
        onUpdate={handleUpdate}
        onDelete={openDeleteConfirm}
      />

      <Modal isOpen={selectedExercise !== null} onClose={closeForm} title={t.form.title}>
        {selectedExercise !== null && (
          <ExerciseForm
            exercise={selectedExercise}
            onCancel={closeForm}
            onSubmit={handleSubmit}
            isSubmitting={updateMutation.isPending}
            backendError={updateMutation.error}
          />
        )}
      </Modal>

      <Modal
        isOpen={selectedExerciseForUpdate !== null}
        onClose={closeUpdateForm}
        title={t.updateForm.title}
      >
        {selectedExerciseForUpdate !== null && (
          <ExerciseUpdateForm
            exercise={selectedExerciseForUpdate}
            onCancel={closeUpdateForm}
            onSubmit={handleUpdateSubmit}
            isSubmitting={updateExerciseMutation.isPending}
            backendError={updateExerciseMutation.error}
          />
        )}
      </Modal>

      <Modal isOpen={isCreating} onClose={closeCreateForm} title={t.createForm.title}>
        {isCreating && (
          <ExerciseCreateForm
            onCancel={closeCreateForm}
            onSubmit={handleCreate}
            isSubmitting={createMutation.isPending}
            backendError={createMutation.error}
          />
        )}
      </Modal>

      <ConfirmModal
        isOpen={deletingExercise !== null}
        onClose={closeDeleteConfirm}
        title={t.deleteDialog.title}
        messageBefore={messages.common.deleteConfirm.before}
        itemName={deletingExercise?.name ?? ''}
        messageAfter={messages.common.deleteConfirm.after}
        onConfirm={() => void handleDelete()}
        isLoading={deleteMutation.isPending}
      />
    </section>
  );
}
