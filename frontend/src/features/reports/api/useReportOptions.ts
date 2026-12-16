import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  loadAdminReportOptions,
  type AdminReportOptions,
} from '../../../shared/api/adminReportOptions';
import { getRoutineApi } from '../../../shared/api/routinesApiSelector';
import type { AuthorizedRoutineProgram } from '../../../shared/types/routine';

export const reportOptionKeys = {
  all: ['reports', 'options'] as const,
  trainerPrograms: ['reports', 'options', 'trainer-programs'] as const,
  adminOptions: ['reports', 'options', 'admin'] as const,
};

/** Lists every program authorized for the authenticated trainer. */
export function useTrainerReportPrograms(): UseQueryResult<AuthorizedRoutineProgram[], Error> {
  return useQuery({
    queryKey: reportOptionKeys.trainerPrograms,
    queryFn: () => getRoutineApi().listAuthorizedPrograms(),
  });
}

/** Lists programs and active trainers for administrator report filters. */
export function useAdminReportOptions(): UseQueryResult<AdminReportOptions, Error> {
  return useQuery({
    queryKey: reportOptionKeys.adminOptions,
    queryFn: () => loadAdminReportOptions(),
  });
}
