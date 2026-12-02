import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { EmptyState } from '../../shared/components/EmptyState';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { messages } from '../../shared/i18n/messages';
import type { MuscleGroup } from '../../shared/types/muscleGroup';
import type { Exercise } from '../exercises/types';
import { RoutineStructureTree } from './RoutineStructureTree';
import type { RoutineDetail, RoutineExerciseComposition, RoutineStatus } from './types';
import styles from './RoutineDetailView.module.css';

const t = messages.routineDetail;

/** Props for the routine detail presentational view. */
export interface RoutineDetailViewProps {
  routine: RoutineDetail | undefined;
  exercises: Exercise[];
  muscleGroups: MuscleGroup[];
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

function formatExerciseName(exerciseId: string, exercisesById: Map<string, Exercise>): string {
  const exercise = exercisesById.get(exerciseId);
  return exercise?.name.trim() || t.exerciseFallback(exerciseId);
}

function formatMuscleGroupName(groupId: string, groupsById: Map<string, MuscleGroup>): string {
  const group = groupsById.get(groupId);
  return group?.name.trim() || t.muscleGroupFallback(groupId);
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
  const columns = useMemo<ColumnDef<RoutineExerciseComposition>[]>(
    () => [
      {
        accessor: 'executionOrder',
        header: t.fields.order,
      },
      {
        accessor: 'exerciseId',
        header: t.fields.exercise,
        sortable: false,
        render: (composition) => formatExerciseName(composition.exerciseId, exercisesById),
      },
      {
        accessor: 'sets',
        header: t.fields.sets,
      },
      {
        accessor: 'repetitions',
        header: t.fields.repetitions,
      },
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

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t.sections.general}</p>
          <h1>{t.title(routine.routineId)}</h1>
        </div>
        <Link to="/routines">{t.back}</Link>
      </header>

      <section className={styles.panel} aria-labelledby="routine-general-heading">
        <h2 id="routine-general-heading">{t.sections.general}</h2>
        <dl className={styles.fields}>
          <DetailField label={t.fields.routineId} value={routine.routineId} />
          <DetailField
            label={t.fields.program}
            value={t.programReference(routine.trainingProgramId)}
          />
          <DetailField
            label={t.fields.trainerCreator}
            value={t.trainerReference(routine.trainerCreatorId)}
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
          <DetailField label={t.fields.intensity} value={t.intensity[parameters.intensityLevel]} />
          <DetailField label={t.fields.strengthRatio} value={`${parameters.strengthRatio}%`} />
          <DetailField label={t.fields.cardioRatio} value={`${parameters.cardioRatio}%`} />
          <DetailField
            label={t.fields.flexibilityRatio}
            value={`${parameters.flexibilityRatio}%`}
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
    </main>
  );
}
