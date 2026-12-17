import { useMemo, useState } from 'react';
import { Badge } from '../../../shared/components/badges/Badge';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { useAuth } from '../../../shared/auth/useAuth';
import { useActiveRoutine } from '../../../shared/hooks/useActiveRoutine';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useProgramDistributions, useRoutineOptionsForPrograms } from '../api/useReportsData';
import type { RoutineOption } from '../api/types';
import type { ReportDefinition } from '../components/reportsRegistry';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import { ProgramIcon } from '../../../shared/components/identity/ProgramIcon';
import { ReportView } from '../components/ReportView';
import { RoutinePerformanceResults } from './RoutinePerformanceResults';
import styles from './RoutinePerformanceReport.module.css';

const t = messages.reports.routinePerformance;

interface RoutineProgramOption {
  id: number;
  name: string;
}

interface RoutineOptionWithProgram extends RoutineOption {
  programId: number;
  programName: string;
}

/** REP-04 selection and role-specific routine context. */
export function RoutinePerformanceReport({ report }: { report: ReportDefinition }) {
  const { user } = useAuth();

  if (user?.role === 'client') {
    return <ClientRoutineSelection report={report} clientId={user.id} />;
  }
  if (user?.role === 'trainer') {
    return <TrainerRoutineSelection report={report} />;
  }
  return <AdministratorRoutineSelection report={report} />;
}

/** Trainer selector constrained to programs the trainer is authorized to use. */
function TrainerRoutineSelection({ report }: { report: ReportDefinition }) {
  const query = useAuthorizedRoutinePrograms();
  const programs = (query.data ?? []).map((program) => ({ id: program.id, name: program.name }));

  return (
    <StaffRoutineSelection
      report={report}
      programs={programs}
      programsPending={query.isPending}
      programsError={query.isError}
      onRetryPrograms={() => void query.refetch()}
    />
  );
}

/** Administrator selector built from all programs represented in REP-05. */
function AdministratorRoutineSelection({ report }: { report: ReportDefinition }) {
  const query = useProgramDistributions();
  const programs = useMemo(() => {
    const uniquePrograms = new Map<number, string>();
    for (const row of query.data ?? []) uniquePrograms.set(row.programId, row.programName);
    return [...uniquePrograms].map(([id, name]) => ({ id, name }));
  }, [query.data]);

  return (
    <StaffRoutineSelection
      report={report}
      programs={programs}
      programsPending={query.isPending}
      programsError={query.isError}
      onRetryPrograms={() => void query.refetch()}
    />
  );
}

/** Client sees only their active routine; the API returns their own performance row. */
function ClientRoutineSelection({
  report,
  clientId,
}: {
  report: ReportDefinition;
  clientId: string;
}) {
  const query = useActiveRoutine(clientId);

  if (query.isPending) {
    return <ReportView report={report} state="loading" />;
  }
  if (query.isError) {
    return <ReportView report={report} state="error" onRetry={() => void query.refetch()} />;
  }
  if (query.data === null || query.data === undefined) {
    return (
      <ReportView report={report} state="ready">
        <EmptyState title={t.noActiveRoutineTitle} description={t.noActiveRoutineDescription} />
      </ReportView>
    );
  }

  return (
    <RoutinePerformanceResults
      report={report}
      routineId={query.data.routineId}
      programName={query.data.programName}
      intensityLevel={query.data.intensity}
      exerciseNames={query.data.exercises.map((exercise) => exercise.name)}
      filters={
        <div className={styles.clientContext}>
          <ProgramIcon size="small" />
          <div>
            <strong>{t.clientContextTitle}</strong>
            <p>{t.clientContextDescription}</p>
          </div>
          <Badge tone="success" compact>
            {t.clientActiveStatus}
          </Badge>
        </div>
      }
    />
  );
}

/** Shared staff picker; routine choices are grouped by their program. */
function StaffRoutineSelection({
  report,
  programs,
  programsPending,
  programsError,
  onRetryPrograms,
}: {
  report: ReportDefinition;
  programs: RoutineProgramOption[];
  programsPending: boolean;
  programsError: boolean;
  onRetryPrograms: () => void;
}) {
  const [selectedRoutineId, setSelectedRoutineId] = useState('');
  const routineQueries = useRoutineOptionsForPrograms(programs);
  const options: RoutineOptionWithProgram[] = routineQueries.flatMap((query, index) => {
    const program = programs[index];
    if (program === undefined) return [];
    return (query.data ?? []).map((routine) => ({
      ...routine,
      programId: program.id,
      programName: program.name,
    }));
  });
  const selectedRoutine = options.find((option) => String(option.routineId) === selectedRoutineId);

  if (programsPending) {
    return (
      <ReportView report={report} state="ready">
        <LoadingState message={t.loadingPrograms} />
      </ReportView>
    );
  }
  if (programsError) {
    return <ReportView report={report} state="error" onRetry={onRetryPrograms} />;
  }
  if (programs.length === 0) {
    return (
      <ReportView report={report} state="ready">
        <EmptyState title={t.noProgramsTitle} description={t.noProgramsDescription} />
      </ReportView>
    );
  }

  const routinesPending = routineQueries.some((query) => query.isPending);
  const routinesError = routineQueries.some((query) => query.isError);
  const retryRoutineQueries = () => {
    void Promise.all(routineQueries.filter((q) => q.isError).map((query) => query.refetch()));
  };

  if (routinesPending) {
    return (
      <ReportView report={report} state="ready">
        <LoadingState message={t.loadingRoutines} />
      </ReportView>
    );
  }
  if (routinesError && options.length === 0) {
    return (
      <ReportView report={report} state="ready">
        <ErrorState
          onRetry={retryRoutineQueries}
          isRetrying={routineQueries.some((query) => query.isFetching)}
        />
      </ReportView>
    );
  }
  if (options.length === 0) {
    return (
      <ReportView report={report} state="ready">
        <EmptyState title={t.noRoutinesTitle} description={t.noRoutinesDescription} />
      </ReportView>
    );
  }

  const selector = (
    <div className={styles.routineSelector}>
      {routinesError && (
        <p role="alert">
          Faltan rutinas de algunos programas.{' '}
          <button type="button" onClick={retryRoutineQueries}>
            Reintentar
          </button>
        </p>
      )}
      <div className={styles.selectorCopy}>
        <div className={styles.routineTitle}>
          <ProgramIcon size="small" />
          <label htmlFor="rep04-routine">{t.routineSelectorLabel}</label>
        </div>
        <p>{t.routineSelectorHint}</p>
      </div>
      <select
        id="rep04-routine"
        value={selectedRoutineId}
        onChange={(event) => setSelectedRoutineId(event.target.value)}
      >
        <option value="">{t.selectRoutineOption}</option>
        {programs.map((program) => {
          const programOptions = options.filter((option) => option.programId === program.id);
          if (programOptions.length === 0) return null;
          return (
            <optgroup key={program.id} label={program.name}>
              {programOptions.map((option) => (
                <option key={option.routineId} value={option.routineId}>
                  {t.routineOptionLabel(
                    option.routineName,
                    option.programName,
                    formatDate(option.creationDate),
                  )}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );

  if (selectedRoutine !== undefined) {
    return (
      <RoutinePerformanceResults
        report={report}
        routineId={String(selectedRoutine.routineId)}
        programName={selectedRoutine.programName}
        intensityLevel={selectedRoutine.intensityLevel}
        exerciseCount={selectedRoutine.exerciseCount}
        filters={selector}
      />
    );
  }

  return (
    <ReportView report={report} state="ready" filters={selector}>
      <EmptyState title={t.selectRoutineTitle} description={t.selectRoutineDescription} />
    </ReportView>
  );
}
