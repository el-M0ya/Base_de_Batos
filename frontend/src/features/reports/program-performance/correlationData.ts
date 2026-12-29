import { intlLocale } from '../../../shared/i18n/locale';
import { messages } from '../../../shared/i18n/messages';
import type { IntensityPerformanceCorrelation } from '../api/types';

/** A program whose coefficient the backend could calculate. */
export type CalculatedCorrelation = IntensityPerformanceCorrelation & { correlation: number };

/** How strong a coefficient is, by its absolute value. */
export type CorrelationStrength = 'weak' | 'moderate' | 'strong';

/** Direction of a coefficient. */
export type CorrelationSign = 'positive' | 'negative' | 'none';

/** Fields the user can sort the calculated programs by (RF-45). */
export type CorrelationSortKey = 'strength' | 'programName' | 'observationCount';

/** Figures of the three summary tiles. */
export interface CorrelationSummary {
  strongest: CalculatedCorrelation | null;
  calculated: number;
  total: number;
  withoutData: number;
}

/** One row of the PDF table. */
export interface CorrelationPdfRow {
  program: string;
  correlation: string;
  reading: string;
  observations: number;
  status: string;
}

// Two decimals with an explicit sign, Spanish style ("+0,75", "-0,40", "0,00").
const correlationFormat = new Intl.NumberFormat(intlLocale, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

/** Formats a Pearson coefficient ("+0,62"), or `fallback` when it was not calculated. */
export function formatCorrelation(value: number | null, fallback: string): string {
  return value === null ? fallback : correlationFormat.format(value);
}

/** Whether the backend calculated the coefficient. */
export function isCalculated(row: IntensityPerformanceCorrelation): row is CalculatedCorrelation {
  return row.correlation !== null;
}

/**
 * Strength of a coefficient, with the usual cut-offs: below 0.3 weak, below
 * 0.7 moderate, otherwise strong.
 */
export function correlationStrength(value: number): CorrelationStrength {
  const size = Math.abs(value);
  if (size < 0.3) return 'weak';
  if (size < 0.7) return 'moderate';
  return 'strong';
}

/** Direction of a coefficient; exactly 0 has none. */
export function correlationSign(value: number): CorrelationSign {
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'none';
}

/** Plain reading of a coefficient, e.g. "Moderada negativa". */
export function correlationReading(value: number): string {
  const t = messages.reports.programPerformance.correlation;
  return t.reading(t.strength[correlationStrength(value)], t.sign[correlationSign(value)]);
}

/** Tiles: strongest coefficient, programs with data and programs without. */
export function summarizeCorrelations(
  rows: readonly IntensityPerformanceCorrelation[],
): CorrelationSummary {
  const calculated = rows.filter(isCalculated);
  let strongest: CalculatedCorrelation | null = null;
  for (const row of calculated) {
    if (strongest === null || Math.abs(row.correlation) > Math.abs(strongest.correlation)) {
      strongest = row;
    }
  }
  return {
    strongest,
    calculated: calculated.length,
    total: rows.length,
    withoutData: rows.length - calculated.length,
  };
}

/** Sorts calculated programs; "strength" compares |r|. Ties fall back to the name. */
export function sortCorrelations(
  rows: readonly CalculatedCorrelation[],
  key: CorrelationSortKey,
  direction: 'asc' | 'desc',
): CalculatedCorrelation[] {
  const sign = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const byName = a.programName.localeCompare(b.programName, 'es');
    if (key === 'programName') return sign * byName;
    const difference =
      key === 'strength'
        ? Math.abs(a.correlation) - Math.abs(b.correlation)
        : a.observationCount - b.observationCount;
    return sign * difference || byName;
  });
}

/** Programs without a coefficient, by name. */
export function uncalculatedCorrelations(
  rows: readonly IntensityPerformanceCorrelation[],
): IntensityPerformanceCorrelation[] {
  return rows
    .filter((row) => !isCalculated(row))
    .sort((a, b) => a.programName.localeCompare(b.programName, 'es'));
}

/** Position of a coefficient on a −1…1 track, as a percentage from the left. */
export function scalePosition(value: number): number {
  return ((Math.max(-1, Math.min(1, value)) + 1) / 2) * 100;
}

/**
 * PDF table: calculated programs in the on-screen order, then the rest.
 *
 * @param texts - Reading of a coefficient, status text and the empty value.
 */
export function toCorrelationPdfRows(
  calculated: readonly CalculatedCorrelation[],
  others: readonly IntensityPerformanceCorrelation[],
  texts: {
    reading: (value: number) => string;
    status: (status: string) => string;
    empty: string;
  },
): CorrelationPdfRow[] {
  return [...calculated, ...others].map((row) => ({
    program: row.programName,
    correlation: formatCorrelation(row.correlation, texts.empty),
    reading: row.correlation === null ? texts.empty : texts.reading(row.correlation),
    observations: row.observationCount,
    status: texts.status(row.calculationStatus),
  }));
}
