import { useMemo } from 'react';
import { useAuth } from '../../../shared/auth/useAuth';
import { useAuthorizedRoutinePrograms } from '../../../shared/hooks/useAuthorizedRoutinePrograms';
import { useAdminReportOptions } from '../api/useReportOptions';
import type { ReportDefinition } from '../components/reportsRegistry';
import { ClientRoutinePerformance } from './ClientRoutinePerformance';
import { StaffRoutinePerformance, type ReportProgram } from './StaffRoutinePerformance';

/** REP-04: picks the view for the signed-in role. */
export function RoutinePerformanceReport({ report }: { report: ReportDefinition }) {
  const { user } = useAuth();

  if (user?.role === 'client') {
    return <ClientRoutinePerformance report={report} clientId={user.id} />;
  }
  if (user?.role === 'trainer') {
    return <TrainerRoutinePerformance report={report} />;
  }
  return <AdministratorRoutinePerformance report={report} />;
}

/** Trainers consult the programs they are authorized for. */
function TrainerRoutinePerformance({ report }: { report: ReportDefinition }) {
  const query = useAuthorizedRoutinePrograms();
  const programs = useMemo<ReportProgram[]>(
    () => (query.data ?? []).map((program) => ({ id: program.id, name: program.name })),
    [query.data],
  );
  return (
    <StaffRoutinePerformance
      report={report}
      source={{
        programs,
        isPending: query.isPending,
        isError: query.isError,
        refetch: () => void query.refetch(),
      }}
    />
  );
}

/** Administrators consult every program (`GET /training-programs`). */
function AdministratorRoutinePerformance({ report }: { report: ReportDefinition }) {
  const query = useAdminReportOptions();
  const programs = useMemo<ReportProgram[]>(
    () =>
      (query.data?.programs ?? []).map((program) => ({
        id: Number(program.id),
        name: program.name,
      })),
    [query.data],
  );
  return (
    <StaffRoutinePerformance
      report={report}
      source={{
        programs,
        isPending: query.isPending,
        isError: query.isError,
        refetch: () => void query.refetch(),
      }}
    />
  );
}
