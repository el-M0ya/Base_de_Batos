import { useMemo } from 'react';
import { Eye } from 'lucide-react';
import { Button } from '../../shared/components/Button';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { EmptyState } from '../../shared/components/EmptyState';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { messages } from '../../shared/i18n/messages';
import type { RoutineStatus, RoutineSummary } from './types';
import styles from './RoutineListView.module.css';

const t = messages.routineList;

/** Minimal program information required to populate the selector. */
export interface RoutineProgramOption {
  id: string;
  name: string;
}

/** Props for the presentational routine list. */
export interface RoutineListViewProps {
  authorizedPrograms: RoutineProgramOption[];
  selectedProgramId: string;
  routines: RoutineSummary[];
  isLoading: boolean;
  isError: boolean;
  onProgramChange: (programId: string) => void;
  onRetry: () => void;
  onOpenDetail: (routineId: string) => void;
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
  return t.status[status];
}

/**
 * Renders routine results and query states without owning data fetching.
 */
export function RoutineListView({
  authorizedPrograms,
  selectedProgramId,
  routines,
  isLoading,
  isError,
  onProgramChange,
  onRetry,
  onOpenDetail,
}: RoutineListViewProps) {
  const columns = useMemo<ColumnDef<RoutineSummary>[]>(
    () => [
      {
        accessor: 'routineId',
        header: t.columns.routineId,
        render: (routine) => (
          <div className={styles.routineCell}>
            <span>{routine.routineId}</span>
            <Button
              variant="ghost"
              onClick={() => onOpenDetail(routine.routineId)}
              aria-label={t.openDetailAccessibleName(routine.routineId)}
              icon={<Eye size={16} aria-hidden="true" />}
            >
              {t.openDetail}
            </Button>
          </div>
        ),
      },
      {
        accessor: 'trainerCreatorId',
        header: t.columns.trainerCreatorId,
      },
      {
        accessor: 'creationDate',
        header: t.columns.creationDate,
        render: (routine) => formatCreationDate(routine.creationDate),
      },
      {
        accessor: 'status',
        header: t.columns.status,
        render: (routine) => formatStatus(routine.status),
      },
    ],
    [onOpenDetail],
  );

  const hasMultiplePrograms = authorizedPrograms.length > 1;
  const hasSelectedProgram = selectedProgramId !== '';

  return (
    <section className={styles.view} aria-labelledby="routine-list-title">
      <header className={styles.header}>
        <div>
          <h1 id="routine-list-title">{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        {hasMultiplePrograms && (
          <div className={styles.programSelector}>
            <label htmlFor="routine-program">{t.programLabel}</label>
            <select
              id="routine-program"
              value={selectedProgramId}
              onChange={(event) => onProgramChange(event.target.value)}
            >
              <option value="">{t.programPlaceholder}</option>
              {authorizedPrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      <div className={styles.content}>
        {authorizedPrograms.length === 0 ? (
          <EmptyState title={t.noProgramsTitle} description={t.noProgramsDescription} />
        ) : !hasSelectedProgram ? (
          <EmptyState title={t.selectProgramTitle} description={t.selectProgramDescription} />
        ) : isLoading ? (
          <LoadingState message={t.loading} />
        ) : isError ? (
          <ErrorState onRetry={onRetry} />
        ) : routines.length === 0 ? (
          <EmptyState title={t.noRoutinesTitle} description={t.noRoutinesDescription} />
        ) : (
          <div className={styles.tableScroller}>
            <DataTable columns={columns} data={routines} ariaLabel={t.tableLabel} />
          </div>
        )}
      </div>
    </section>
  );
}
