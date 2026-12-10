import { useMemo } from 'react';
import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { messages } from '../../../shared/i18n/messages';
import type { MuscleGroup } from '../../../shared/types/muscleGroup';
import type {
  Routine,
  RoutineCompositionEntry,
  RoutineStatus,
} from '../../../shared/types/routine';
import type { Exercise } from '../../exercises/api/types';
import { TrainingSessionsSection } from '../../training-sessions/TrainingSessionsSection';
import type { UserRole } from '../../../shared/types/roles';
import { RoutineStructureTree } from '../components/RoutineStructureTree';
import styles from './ClientAssignedRoutineView.module.css';

const t = messages.routineDetail;
const pageText = messages.clientAssignedRoutine;

interface ClientAssignedRoutineViewProps {
  routine: Routine;
  /** Active assignment identifier, for the next session-registration layer. */
  activeAssignmentId?: string | null;
  assignmentStatus?: 'loading' | 'error' | 'ready' | undefined;
  onAssignmentRetry?: (() => void) | undefined;
  isAssignmentRetrying?: boolean;
  role?: UserRole | undefined;
  exercises: Exercise[];
  muscleGroups: MuscleGroup[];
}

function formatCreationDate(value: string): string {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return messages.common.emptyValue;

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function formatStatus(status: RoutineStatus): string {
  return messages.routineList.status[status];
}

function formatIntensity(value: string): string {
  const normalized = value.trim().toUpperCase();
  const key =
    normalized === 'BAJO'
      ? 'LOW'
      : normalized === 'MEDIO'
        ? 'MEDIUM'
        : normalized === 'ALTO'
          ? 'HIGH'
          : normalized;
  return t.intensity[key as keyof typeof t.intensity] ?? value;
}

function formatExerciseName(exerciseId: number, exercisesById: Map<string, Exercise>): string {
  const id = String(exerciseId);
  const exercise =
    exercisesById.get(id) ??
    // The existing demo exercise catalog prefixes its numeric ids.
    exercisesById.get(`exercise-${id}`);
  return exercise?.name.trim() || t.exerciseFallback(id);
}

function formatMuscleGroupName(groupId: number, groupsById: Map<string, MuscleGroup>): string {
  const id = String(groupId);
  const group =
    groupsById.get(id) ??
    // The demo muscle-group catalog uses the same prefix convention.
    groupsById.get(`muscle-group-${id}`);
  return group?.name.trim() || t.muscleGroupFallback(id);
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.detailField}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Presents the client's assigned routine without trainer-only actions or history. */
export function ClientAssignedRoutineView({
  routine,
  activeAssignmentId,
  assignmentStatus,
  onAssignmentRetry,
  isAssignmentRetrying,
  role,
  exercises,
  muscleGroups,
}: ClientAssignedRoutineViewProps) {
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
        render: (entry) => formatExerciseName(entry.idExercise, exercisesById),
      },
      { accessor: 'sets', header: t.fields.sets },
      { accessor: 'repetitions', header: t.fields.repetitions },
      {
        accessor: 'restSeconds',
        header: t.fields.rest,
        render: (entry) => t.seconds(entry.restSeconds),
      },
    ],
    [exercisesById],
  );
  const parameters = routine.parameters;
  const coveredGroups = parameters.coveredMuscleGroupIds.map((id) => ({
    id,
    name: formatMuscleGroupName(id, groupsById),
  }));
  const proportions = [
    { key: 'strength', label: 'strengthRatio', value: parameters.strengthRatio },
    { key: 'cardio', label: 'cardioRatio', value: parameters.cardioRatio },
    { key: 'flexibility', label: 'flexibilityRatio', value: parameters.flexibilityRatio },
  ] as const;

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>{pageText.assignedRoutine}</p>
          <h1>{pageText.title}</h1>
        </div>
      </header>

      <section className={styles.identity} aria-label={pageText.assignedRoutine}>
        <div className={styles.identityMain}>
          <span className={styles.routineId}>{t.title(String(routine.id))}</span>
          <span className={styles.status}>{formatStatus(routine.status)}</span>
        </div>
        <dl className={styles.identityDetails}>
          <DetailField
            label={t.fields.creationDate}
            value={formatCreationDate(routine.creationDate)}
          />
          <DetailField label={t.fields.status} value={formatStatus(routine.status)} />
        </dl>
      </section>

      <section className={styles.parameters} aria-labelledby="client-routine-parameters">
        <div className={styles.sectionHeading}>
          <h2 id="client-routine-parameters">{t.sections.parameters}</h2>
          <p>{pageText.distribution}</p>
        </div>
        <div className={styles.parameterGrid}>
          <DetailField label={t.fields.totalExercises} value={String(parameters.totalExercises)} />
          <DetailField
            label={t.fields.intensity}
            value={formatIntensity(parameters.intensityLevel)}
          />
          <div className={styles.proportionList}>
            {proportions.map(({ key, label, value }) => (
              <div className={styles.proportion} key={key}>
                <div className={styles.proportionLabel}>
                  <span>{t.fields[label]}</span>
                  <strong>{value.toFixed(2)}%</strong>
                </div>
                <div
                  className={styles.proportionTrack}
                  role="img"
                  aria-label={`${t.fields[label]}: ${value.toFixed(2)}%`}
                >
                  <span className={styles[key]} style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className={styles.detailField}>
            <dt>{t.fields.coveredMuscleGroups}</dt>
            <dd>
              {coveredGroups.length > 0 ? (
                <ul className={styles.groupList}>
                  {coveredGroups.map((group) => (
                    <li key={group.id}>{group.name}</li>
                  ))}
                </ul>
              ) : (
                pageText.noGroups
              )}
            </dd>
          </div>
        </div>
      </section>

      <div className={styles.workoutGrid}>
        <section className={styles.composition} aria-labelledby="client-routine-composition">
          <h2 id="client-routine-composition">{t.sections.composition}</h2>
          {routine.composition.length > 0 ? (
            <div className={styles.tableScroller}>
              <DataTable
                columns={columns}
                data={[...routine.composition].sort(
                  (left, right) => left.executionOrder - right.executionOrder,
                )}
                ariaLabel={t.tableLabel}
              />
            </div>
          ) : (
            <EmptyState
              title={t.emptyCompositionTitle}
              description={t.emptyCompositionDescription}
            />
          )}
        </section>

        <RoutineStructureTree structure={routine.structure} exercises={exercises} />
      </div>
      {role === 'client' && (
        <TrainingSessionsSection
          assignmentId={activeAssignmentId}
          assignmentStatus={assignmentStatus}
          onAssignmentRetry={onAssignmentRetry}
          isAssignmentRetrying={isAssignmentRetrying}
          role={role}
        />
      )}
    </main>
  );
}
