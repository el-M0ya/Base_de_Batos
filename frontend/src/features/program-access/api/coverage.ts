import { scopeAllows, type ProgramOption, type TrainerAuthorization } from './types';

/** A program that is missing someone to generate or to validate its routines. */
export interface ProgramCoverageGap {
  /** Program identifier. */
  programId: string;
  /** Program name. */
  programName: string;
  /** No trainer can generate routines for it today. */
  missingGenerate: boolean;
  /** No trainer can validate its routines today. */
  missingValidate: boolean;
}

/**
 * Returns whether an authorization is in effect on a day.
 *
 * @remarks
 * Dates are `YYYY-MM-DD`, so comparing the strings compares the dates.
 *
 * @param authorization - Authorization to check.
 * @param today - Day to check, as `YYYY-MM-DD`.
 */
function isInEffect(authorization: TrainerAuthorization, today: string): boolean {
  return (
    authorization.startDate <= today &&
    (authorization.endDate === null || authorization.endDate >= today)
  );
}

/**
 * Finds the programs without a trainer authorized today to generate routines,
 * or to validate them. Either gap blocks routines of that program: none can be
 * generated, or none can be approved.
 *
 * @param programs - Every workout program.
 * @param authorizations - Every trainer authorization.
 * @param today - Current day as `YYYY-MM-DD` (see `todayIsoDate`).
 * @returns The programs with at least one gap, in the order of `programs`.
 */
export function findCoverageGaps(
  programs: readonly ProgramOption[],
  authorizations: readonly TrainerAuthorization[],
  today: string,
): ProgramCoverageGap[] {
  const current = authorizations.filter((authorization) => isInEffect(authorization, today));
  const covers = (programId: string, operation: 'generate' | 'validate') =>
    current.some(
      (authorization) =>
        authorization.programId === programId && scopeAllows(authorization.scope, operation),
    );

  return programs
    .map((program) => ({
      programId: program.id,
      programName: program.name,
      missingGenerate: !covers(program.id, 'generate'),
      missingValidate: !covers(program.id, 'validate'),
    }))
    .filter((gap) => gap.missingGenerate || gap.missingValidate);
}
