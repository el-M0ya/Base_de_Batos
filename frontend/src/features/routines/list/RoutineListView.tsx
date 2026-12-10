import { useMemo } from 'react';
import { Eye } from 'lucide-react';
import { Button } from '../../../shared/components/forms/Button';
import { DataTable } from '../../../shared/components/DataTable/DataTable';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import { messages } from '../../../shared/i18n/messages';
import type { AuthorizedRoutineProgram, RoutineSummary } from '../../../shared/types/routine';
import styles from './RoutineListView.module.css';

const t = messages.routineList;

/** Props for the presentational routine list. */
export interface RoutineListViewProps {
  authorizedPrograms: AuthorizedRoutineProgram[];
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
        accessor: 'id',
        header: t.columns.routineId,
        render: (routine) => (
          <div className={styles.routineCell}>
            <span>{routine.id}</span>
            <Button
              variant="ghost"
              onClick={() => onOpenDetail(String(routine.id))}
              aria-label={t.openDetailAccessibleName(String(routine.id))}
              icon={<Eye size={16} aria-hidden="true" />}
            >
              {t.openDetail}
            </Button>
          </div>
        ),
      },
      {
        accessor: 'idTrainerCreator',
        header: t.columns.trainerCreatorId,
      },
      {
        accessor: 'creationDate',
        header: t.columns.creationDate,
        // Secondary information in subtle gray, like the dates of the other tables.
        render: (routine) => (
          <span className={styles.date}>{formatCreationDate(routine.creationDate)}</span>
        ),
      },
      {
        accessor: 'status',
        header: t.columns.status,
        // Same status look as the routine assignment screen.
        render: (routine) => <RoutineStatusBadge status={routine.status} />,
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
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 id="routine-list-title" className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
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
