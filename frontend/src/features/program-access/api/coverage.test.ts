import { describe, expect, it } from 'vitest';
import { findCoverageGaps } from './coverage';
import type { AuthorizationScope, TrainerAuthorization } from './types';

const programs = [
  { id: 'p1', name: 'Fuerza y potencia' },
  { id: 'p2', name: 'Rendimiento atlético' },
  { id: 'p3', name: 'Recuperación activa' },
];

function authorization(
  programId: string,
  scope: AuthorizationScope,
  startDate = '2026-01-01',
  endDate: string | null = null,
): TrainerAuthorization {
  return {
    trainerId: 't1',
    trainerName: 'Marcos García',
    programId,
    programName: programId,
    scope,
    startDate,
    endDate,
  };
}

describe('findCoverageGaps', () => {
  it('marks what each program is missing and skips the covered ones', () => {
    const gaps = findCoverageGaps(
      programs,
      [authorization('p1', 'both'), authorization('p3', 'generate')],
      '2026-12-07',
    );

    expect(gaps).toEqual([
      {
        programId: 'p2',
        programName: 'Rendimiento atlético',
        missingGenerate: true,
        missingValidate: true,
      },
      {
        programId: 'p3',
        programName: 'Recuperación activa',
        missingGenerate: false,
        missingValidate: true,
      },
    ]);
  });

  it('combines the permissions of different trainers in the same program', () => {
    const gaps = findCoverageGaps(
      programs.slice(0, 1),
      [authorization('p1', 'generate'), authorization('p1', 'validate')],
      '2026-12-07',
    );

    expect(gaps).toEqual([]);
  });

  it('ignores authorizations that have not started or have already ended', () => {
    const gaps = findCoverageGaps(
      programs.slice(0, 1),
      [
        authorization('p1', 'both', '2026-12-08'),
        authorization('p1', 'both', '2026-01-01', '2026-12-06'),
      ],
      '2026-12-07',
    );

    expect(gaps).toHaveLength(1);
  });

  it('counts the first and the last day of the validity period', () => {
    const today = '2026-12-07';

    expect(
      findCoverageGaps(programs.slice(0, 1), [authorization('p1', 'both', today)], today),
    ).toEqual([]);
    expect(
      findCoverageGaps(
        programs.slice(0, 1),
        [authorization('p1', 'both', '2026-01-01', today)],
        today,
      ),
    ).toEqual([]);
  });
});
