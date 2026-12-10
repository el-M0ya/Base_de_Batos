import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { messages } from '../../../shared/i18n/messages';
import type {
  Routine,
  RoutineCompositionEntry,
  RoutineStatus,
  RoutineValidation,
} from '../../../shared/types/routine';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type { Exercise } from '../../exercises/api/types';
import { RoutineStructureTree } from '../components/RoutineStructureTree';
import { RoutineValidationHistory } from './RoutineValidationHistory';
import styles from './RoutineDetailView.module.css';

const t = messages.routineDetail;

/** Props for the routine detail presentational view. */
export interface RoutineDetailViewProps {
  routine: Routine | undefined;
  exercises: Exercise[];
  muscleGroups: MuscleGroup[];
  validations?: RoutineValidation[];
  state: 'loading' | 'error' | 'not-found' | 'ready';
  onRetry: () => void;
  isRetrying?: boolean;
}

function formatCreationDate(value: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) {
    return messages.common.emptyValue;
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function formatStatus(status: RoutineStatus): string {
  return messages.routineList.status[status];
}

function formatExerciseName(exerciseId: number, exercisesById: Map<string, Exercise>): string {
  const id = String(exerciseId);
  const exercise = exercisesById.get(id);
  return exercise?.name.trim() || t.exerciseFallback(id);
}

function formatMuscleGroupName(groupId: number, groupsById: Map<string, MuscleGroup>): string {
  const id = String(groupId);
  const group = groupsById.get(id);
  return group?.name.trim() || t.muscleGroupFallback(id);
}

/** Displays one label/value pair in the routine metadata panels. */
function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.field}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Presents routine metadata, generation parameters, composition, and structure. */
export function RoutineDetailView({
  routine,
  exercises,
  muscleGroups,
  validations = [],
  state,
  onRetry,
  isRetrying = false,
}: RoutineDetailViewProps) {
  const exercisesById = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );
  const groupsById = useMemo(
    () => new Map(muscleGroups.map((group) => [group.id, group])),
    [muscleGroups],
  );
  const columns = useMemo<ColumnDef<RoutineCompositionEntry>[]>(
    () => [
      { accessor: 'executionOrder', header: t.fields.order },
      {
        accessor: 'idExercise',
        header: t.fields.exercise,
        sortable: false,
        render: (composition) => formatExerciseName(composition.idExercise, exercisesById),
      },
      { accessor: 'sets', header: t.fields.sets },
      { accessor: 'repetitions', header: t.fields.repetitions },
      {
        accessor: 'restSeconds',
        header: t.fields.rest,
        render: (composition) => t.seconds(composition.restSeconds),
      },
    ],
    [exercisesById],
  );

  if (state === 'loading') {
    return <LoadingState message={t.loading} />;
  }

  if (state === 'error') {
    return <ErrorState onRetry={onRetry} isRetrying={isRetrying} />;
  }

  if (state === 'not-found' || routine === undefined) {
    return <EmptyState title={t.notFoundTitle} description={t.notFoundDescription} />;
  }

  const parameters = routine.parameters;
  const coveredGroups = parameters.coveredMuscleGroupIds.map((groupId) => ({
    id: groupId,
    name: formatMuscleGroupName(groupId, groupsById),
  }));
  const intensity = parameters.intensityLevel as keyof typeof t.intensity;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t.sections.general}</p>
          <h1>{t.title(String(routine.id))}</h1>
        </div>
        <Link to="/routines">{t.back}</Link>
      </header>

      <section className={styles.panel} aria-labelledby="routine-general-heading">
        <h2 id="routine-general-heading">{t.sections.general}</h2>
        <dl className={styles.fields}>
          <DetailField label={t.fields.routineId} value={String(routine.id)} />
          <DetailField
            label={t.fields.program}
            value={t.programReference(String(routine.idWorkoutProgram))}
          />
          <DetailField
            label={t.fields.trainerCreator}
            value={t.trainerReference(String(routine.idTrainerCreator))}
          />
          <DetailField
            label={t.fields.creationDate}
            value={formatCreationDate(routine.creationDate)}
          />
          <DetailField label={t.fields.status} value={formatStatus(routine.status)} />
        </dl>
      </section>

      <section className={styles.panel} aria-labelledby="routine-parameters-heading">
        <h2 id="routine-parameters-heading">{t.sections.parameters}</h2>
        <dl className={styles.fields}>
          <DetailField label={t.fields.totalExercises} value={String(parameters.totalExercises)} />
          <DetailField
            label={t.fields.intensity}
            value={t.intensity[intensity] ?? parameters.intensityLevel}
          />
          <DetailField
            label={t.fields.strengthRatio}
            value={`${parameters.strengthRatio.toFixed(2)}%`}
          />
          <DetailField
            label={t.fields.cardioRatio}
            value={`${parameters.cardioRatio.toFixed(2)}%`}
          />
          <DetailField
            label={t.fields.flexibilityRatio}
            value={`${parameters.flexibilityRatio.toFixed(2)}%`}
          />
          <div className={styles.field}>
            <dt>{t.fields.coveredMuscleGroups}</dt>
            <dd>
              {coveredGroups.length > 0 ? (
                <ul className={styles.tagList}>
                  {coveredGroups.map((group) => (
                    <li key={group.id}>{group.name}</li>
                  ))}
                </ul>
              ) : (
                messages.common.emptyValue
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className={styles.panel} aria-labelledby="routine-composition-heading">
        <h2 id="routine-composition-heading">{t.sections.composition}</h2>
        {routine.composition.length === 0 ? (
          <EmptyState title={t.emptyCompositionTitle} description={t.emptyCompositionDescription} />
        ) : (
          <div className={styles.tableScroller}>
            <DataTable columns={columns} data={routine.composition} ariaLabel={t.tableLabel} />
          </div>
        )}
      </section>

      <RoutineStructureTree structure={routine.structure} exercises={exercises} />
      <RoutineValidationHistory validations={validations} />
    </main>
  );
}
