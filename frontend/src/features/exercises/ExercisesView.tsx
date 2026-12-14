import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { Alert } from '../../shared/components/feedback/Alert';
import { ExportPdfButton } from '../../shared/components/actions/ExportPdfButton';
import { useAccountNames } from '../../shared/hooks/useAccountNames';
import { buildPdfTable } from '../../shared/export/buildPdfTable';
import type { PdfExportOptions } from '../../shared/export/exportToPdf';
import { Modal } from '../../shared/components/feedback/Modal';
import { ExerciseForm } from './ExerciseForm';
import { ExerciseCardList } from './ExerciseCardList';
import { exerciseColumns } from './exerciseColumns';
import { useExercises, useUpdateExerciseClassification } from './api/useExercises';
import type { Exercise, ExerciseClassificationInput } from './api/types';
import { messages } from '../../shared/i18n/messages';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';
import styles from './ExercisesView.module.css';

const t = messages.exercises;

function isExerciseOwner(exercise: Exercise, user: ReturnType<typeof useAuth>['user']) {
  return user?.role === 'trainer' && String(exercise.trainerId) === String(user.id);
}

/**
 * Coordinates the exercise cards, reclassification modal and update mutation.
 *
 * @remarks
 * The cards and the PDF export share one order (A–Z by name), so the PDF
 * always matches the screen. Creator names come from the shared account name
 * lookup; ids that are not numbers (mock data) simply keep the fallback.
 */
export function ExercisesView() {
  const { user } = useAuth();
  const exercisesQuery = useExercises();
  const updateMutation = useUpdateExerciseClassification();
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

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
      setSelectedExercise(exercise);
    }
  }

  async function handleSubmit(input: ExerciseClassificationInput) {
    if (selectedExercise === null) return;

    await updateMutation.mutateAsync({
      id: selectedExercise.id,
      input,
    });
    setSelectedExercise(null);
  }

  // Closing is ignored while saving, whatever the trigger (✕, Escape or a
  // click outside), so the form is never dismissed halfway through a save.
  function closeForm() {
    if (updateMutation.isPending) return;
    setSelectedExercise(null);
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
        <ExportPdfButton
          getExport={getExport}
          disabled={exercisesQuery.isLoading || exercises.length === 0}
        />
      </div>

      {exercisesQuery.error !== null && exercisesQuery.error !== undefined && (
        <Alert>{exercisesQuery.error.message || t.loadError}</Alert>
      )}

      <ExerciseCardList
        exercises={exercises}
        isLoading={exercisesQuery.isLoading}
        creatorNames={creatorNames}
        onReclassify={handleReclassify}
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
    </section>
  );
}
