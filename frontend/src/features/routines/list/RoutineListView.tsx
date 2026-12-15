import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { ChoiceChips, type ChoiceChipOption } from '../../../shared/components/forms/ChoiceChips';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { ListCard } from '../../../shared/components/lists/ListCard';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type {
  AuthorizedRoutineProgram,
  RoutineStatus,
  RoutineSummary,
} from '../../../shared/types/routine';
import { ROUTINE_STATUS_FILTER_ORDER, type RoutineStatusFilter } from './routineListFilter';
import styles from './RoutineListView.module.css';

const t = messages.routineList;

/** Props for the presentational routine list. */
export interface RoutineListViewProps {
  authorizedPrograms: AuthorizedRoutineProgram[];
  /** Program used as filter; empty string shows the routines of all programs. */
  selectedProgramId: string;
  selectedStatus: RoutineStatusFilter;
  /** Routines to show, already filtered and sorted. */
  routines: RoutineSummary[];
  /** Routines of the selected program(s) before the status filter. */
  totalCount: number;
  /** Routines per status in the selected program(s), for the chip counters. */
  statusCounts: Record<RoutineStatus, number>;
  /** Names of the creator trainers by id; a missing name falls back to "Entrenador #id". */
  creatorNames: ReadonlyMap<number, string>;
  isLoading: boolean;
  isError: boolean;
  onProgramChange: (programId: string) => void;
  onStatusChange: (status: RoutineStatusFilter) => void;
  onRetry: () => void;
}

/** "Todas" plus the statuses that have routines (or are selected), with their counters. */
function statusChipOptions(
  selectedStatus: RoutineStatusFilter,
  totalCount: number,
  statusCounts: Record<RoutineStatus, number>,
): ChoiceChipOption[] {
  return [
    { value: 'ALL', label: t.statusFilter.ALL, count: totalCount },
    ...ROUTINE_STATUS_FILTER_ORDER.filter(
      (status) => statusCounts[status] > 0 || status === selectedStatus,
    ).map((status) => ({
      value: status,
      label: t.statusFilter[status],
      count: statusCounts[status],
    })),
  ];
}

/**
 * Renders the routine filters and the routines as clickable cards, without owning data fetching.
 */
export function RoutineListView({
  authorizedPrograms,
  selectedProgramId,
  selectedStatus,
  routines,
  totalCount,
  statusCounts,
  creatorNames,
  isLoading,
  isError,
  onProgramChange,
  onStatusChange,
  onRetry,
}: RoutineListViewProps) {
  const hasMultiplePrograms = authorizedPrograms.length > 1;
  const isProgramFiltered = selectedProgramId !== '';
  // The program name only helps when routines of several programs are mixed.
  const showProgramName = hasMultiplePrograms && !isProgramFiltered;
  const programNames = new Map(authorizedPrograms.map((program) => [program.id, program.name]));
  // A single program with no routines leaves nothing to filter.
  const showFilters = !isLoading && !isError && (hasMultiplePrograms || totalCount > 0);

  function renderContent() {
    if (authorizedPrograms.length === 0) {
      return <EmptyState title={t.noProgramsTitle} description={t.noProgramsDescription} />;
    }
    if (isLoading) {
      return <LoadingState message={t.loading} />;
    }
    if (isError) {
      return <ErrorState onRetry={onRetry} />;
    }
    if (totalCount === 0) {
      return isProgramFiltered ? (
        <EmptyState title={t.noProgramRoutinesTitle} description={t.noProgramRoutinesDescription} />
      ) : (
        <EmptyState title={t.noRoutinesTitle} description={t.noRoutinesDescription} />
      );
    }
    if (routines.length === 0) {
      return (
        <EmptyState title={t.noStatusRoutinesTitle} description={t.noStatusRoutinesDescription} />
      );
    }

    return (
      <>
        <p className={styles.count}>{t.count(routines.length)}</p>
        <ul className={styles.list} aria-label={t.listLabel}>
          {routines.map((routine) => (
            <li key={routine.id}>
              <ListCard
                to={`/routines/${routine.id}`}
                title={routine.name}
                eyebrow={
                  showProgramName
                    ? (programNames.get(routine.idWorkoutProgram) ??
                      messages.routineDetail.programReference(String(routine.idWorkoutProgram)))
                    : undefined
                }
                leading={<ProgramIcon programId={routine.idWorkoutProgram} />}
                meta={[
                  messages.routineName.reference(String(routine.id)),
                  messages.routineDetail.createdBy(
                    creatorNames.get(routine.idTrainerCreator) ??
                      messages.routineDetail.trainerReference(String(routine.idTrainerCreator)),
                  ),
                ]}
                trailing={<RoutineStatusBadge status={routine.status} size="large" hideLabel />}
                note={t.createdOn(formatDate(routine.creationDate))}
              />
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section className={styles.view} aria-labelledby="routine-list-title">
      <header>
        <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
        <h1 id="routine-list-title" className={styles.title}>
          {t.title}
        </h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>

      {showFilters && (
        <div className={styles.filters}>
          {hasMultiplePrograms && (
            <SelectField
              className={styles.programField}
              label={t.programLabel}
              options={[
                { value: '', label: t.allPrograms },
                ...authorizedPrograms.map((program) => ({
                  value: String(program.id),
                  label: program.name,
                })),
              ]}
              value={selectedProgramId}
              onChange={(event) => onProgramChange(event.target.value)}
            />
          )}
          {totalCount > 0 && (
            <ChoiceChips
              legend={t.statusLabel}
              hideLegend
              options={statusChipOptions(selectedStatus, totalCount, statusCounts)}
              value={selectedStatus}
              onChange={(value) => onStatusChange(value as RoutineStatusFilter)}
            />
          )}
        </div>
      )}

      <div className={styles.content}>{renderContent()}</div>
    </section>
  );
}
