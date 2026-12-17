import { describe, expect, it } from 'vitest';
import type { AdjustmentCohortComparison, IntensityPerformanceCorrelation } from '../api/types';
import {
  differenceInPoints,
  filterComparisons,
  filterOptions,
  sortComparisons,
  toAdjustmentPdfRows,
} from './adjustmentData';
import {
  correlationReading,
  correlationSign,
  correlationStrength,
  formatCorrelation,
  isCalculated,
  scalePosition,
  sortCorrelations,
  summarizeCorrelations,
  toCorrelationPdfRows,
  uncalculatedCorrelations,
} from './correlationData';
import { parseSection } from './sections';

function correlation(
  programName: string,
  value: number | null,
  observationCount = 5,
): IntensityPerformanceCorrelation {
  return {
    programId: programName.length,
    programName,
    correlation: value,
    observationCount,
    calculationStatus: value === null ? 'INSUFFICIENT_DATA' : 'CALCULATED',
  };
}

function comparison(
  siteName: string,
  programName: string,
  cohort: number | null,
  site: number | null,
): AdjustmentCohortComparison {
  return {
    siteId: siteName.length,
    siteName,
    programId: programName.length,
    programName,
    adjustmentClientCount: 2,
    adjustmentCohortCompletionRate: cohort,
    siteAverageCompletionRate: site,
  };
}

describe('correlationData', () => {
  const rows = [
    correlation('Fuerza', -0.62, 14),
    correlation('Cardio', 0.21, 6),
    correlation('Yoga', 0.8, 3),
    correlation('Movilidad', null, 1),
  ];

  it('reads strength and sign with the usual cut-offs', () => {
    expect(correlationStrength(0.29)).toBe('weak');
    expect(correlationStrength(-0.3)).toBe('moderate');
    expect(correlationStrength(0.7)).toBe('strong');
    expect(correlationSign(0)).toBe('none');
    expect(correlationReading(-0.62)).toBe('Moderada negativa');
    expect(formatCorrelation(0.5, '—')).toBe('+0,50');
    expect(formatCorrelation(null, '—')).toBe('—');
  });

  it('summarizes the strongest coefficient and the programs with and without data', () => {
    const summary = summarizeCorrelations(rows);
    expect(summary.strongest?.programName).toBe('Yoga');
    expect(summary).toMatchObject({ calculated: 3, total: 4, withoutData: 1 });
  });

  it('sorts by |r|, name or observations', () => {
    const calculated = rows.filter(isCalculated);
    const names = (key: Parameters<typeof sortCorrelations>[1], direction: 'asc' | 'desc') =>
      sortCorrelations(calculated, key, direction).map((row) => row.programName);
    expect(names('strength', 'desc')).toEqual(['Yoga', 'Fuerza', 'Cardio']);
    expect(names('programName', 'asc')).toEqual(['Cardio', 'Fuerza', 'Yoga']);
    expect(names('observationCount', 'desc')).toEqual(['Fuerza', 'Cardio', 'Yoga']);
  });

  it('places the coefficient on the track and lists the rest for the PDF', () => {
    expect(scalePosition(-1)).toBe(0);
    expect(scalePosition(0)).toBe(50);
    expect(scalePosition(3)).toBe(100);
    const others = uncalculatedCorrelations(rows);
    const pdf = toCorrelationPdfRows(rows.filter(isCalculated).slice(0, 1), others, {
      reading: () => 'lectura',
      status: (status) => status,
      empty: '—',
    });
    expect(pdf).toEqual([
      {
        program: 'Fuerza',
        correlation: '-0,62',
        reading: 'lectura',
        observations: 14,
        status: 'CALCULATED',
      },
      {
        program: 'Movilidad',
        correlation: '—',
        reading: '—',
        observations: 1,
        status: 'INSUFFICIENT_DATA',
      },
    ]);
  });
});

describe('adjustmentData', () => {
  const rows = [
    comparison('Centro', 'Fuerza', 0.62, 0.78),
    comparison('Playa', 'Movilidad', 0.9, 0.7),
    comparison('Centro', 'Movilidad', null, 0.7),
  ];

  it('measures the difference in points, or null without both rates', () => {
    const [below, , missing] = rows;
    expect(below && differenceInPoints(below)).toBe(-16);
    expect(missing && differenceInPoints(missing)).toBeNull();
  });

  it('builds the filter options and filters by site and program', () => {
    expect(filterOptions(rows, (row) => [row.siteId, row.siteName])).toEqual([
      { value: '6', label: 'Centro' },
      { value: '5', label: 'Playa' },
    ]);
    expect(filterComparisons(rows, { siteId: '6', programId: '' })).toHaveLength(2);
    expect(filterComparisons(rows, { siteId: '6', programId: '9' })).toHaveLength(1);
  });

  it('sorts by difference with missing ones last in both directions', () => {
    const order = (direction: 'asc' | 'desc') =>
      sortComparisons(rows, 'difference', direction).map((row) => row.siteName + row.programName);
    expect(order('asc')).toEqual(['CentroFuerza', 'PlayaMovilidad', 'CentroMovilidad']);
    expect(order('desc')).toEqual(['PlayaMovilidad', 'CentroFuerza', 'CentroMovilidad']);
    expect(sortComparisons(rows, 'siteName', 'asc').map((row) => row.programName)).toEqual([
      'Fuerza',
      'Movilidad',
      'Movilidad',
    ]);
  });

  it('builds the PDF rows', () => {
    expect(
      toAdjustmentPdfRows(rows.slice(0, 1), {
        percent: (value) => String(value),
        difference: (points) => String(points),
      }),
    ).toEqual([
      {
        site: 'Centro',
        program: 'Fuerza',
        clients: 2,
        cohort: '0.62',
        siteAverage: '0.78',
        difference: '-16',
      },
    ]);
  });
});

describe('parseSection', () => {
  it('accepts the three sections and falls back to correlation', () => {
    expect(parseSection('adjustments')).toBe('adjustments');
    expect(parseSection('nope')).toBe('correlation');
    expect(parseSection(null)).toBe('correlation');
  });
});
