import type { Rep03Result } from '../api/types';
import { messages } from '../../../shared/i18n/messages';
import { formatDate } from '../../../shared/i18n/formatDate';
import { plural } from '../../../shared/i18n/plural';
import type { ChartDatum } from '../components/ChartPanel';
import { routineName } from '../../../shared/i18n/routineName';

const t = messages.reports.rep03;

/** Returns the Spanish label for a validation decision. */
export function translateRep03Decision(decision: string): string {
  if (decision === 'APPROVED') return t.decisions.approved;
  if (decision === 'REJECTED') return t.decisions.rejected;
  return t.decisions.unknown(decision);
}

/** Groups validation events by their translated decision. */
export function reviewerValidationsChartData(rows: readonly Rep03Result[]): ChartDatum[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = translateRep03Decision(row.decision);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, value]) => ({ label, value }));
}

/** Builds segments for the segmented bar chart. */
export function buildDecisionSegments(
  rows: readonly Rep03Result[],
): { label: string; value: number; color: string; key: string }[] {
  const approved = rows.filter((r) => r.decision === 'APPROVED').length;
  const rejected = rows.filter((r) => r.decision === 'REJECTED').length;

  return [
    { key: 'approved', label: t.decisions.approved, value: approved, color: 'var(--color-success)' },
    { key: 'rejected', label: t.decisions.rejected, value: rejected, color: 'var(--color-error)' },
  ];
}

/** Returns summary counts for the tiles. */
export function getSummaryCounts(rows: readonly Rep03Result[]) {
  const total = rows.length;
  const approved = rows.filter((r) => r.decision === 'APPROVED').length;
  const rejected = rows.filter((r) => r.decision === 'REJECTED').length;
  const rate = total > 0 ? Math.round((approved / total) * 100) : 0;

  return {
    total,
    approved,
    rejected,
    approvalRate: rate,
  };
}

/** Returns the routine name with fallback using shared utility. */
export function getRoutineName(row: Rep03Result): string {
  return routineName(undefined, row.idRoutine);
}

/** Format validation date for display. */
export function formatValidationDate(date: string): string {
  return `${t.datePrefix} ${formatDate(date)}`;
}

/** Get decision badge tone. */
export function getDecisionTone(decision: string): 'success' | 'error' | 'neutral' {
  if (decision === 'APPROVED') return 'success';
  if (decision === 'REJECTED') return 'error';
  return 'neutral';
}

/** Get leading icon for the card. */
export function getDecisionIcon(decision: string): 'check' | 'x' {
  return decision === 'APPROVED' ? 'check' : 'x';
}

/** Sort rows and return sorted Rep03Result array. */
export function sortReviewerValidations(
  rows: readonly Rep03Result[],
  sortBy: keyof Rep03Result,
  direction: 'asc' | 'desc',
): Rep03Result[] {
  return [...rows].sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    if (av === undefined || av === null) return 1;
    if (bv === undefined || bv === null) return -1;
    const cmp = String(av).localeCompare(String(bv), 'es', { numeric: true, sensitivity: 'base' });
    return direction === 'asc' ? cmp : -cmp;
  });
}

/** Sort options for the results. */
export const REVIEWER_VALIDATIONS_SORT_OPTIONS = [
  { value: 'validationDate', label: t.columns.validationDate },
  { value: 'idRoutine', label: t.columns.idRoutine },
  { value: 'decision', label: t.columns.decision },
] as const;

/** Default sort: newest validation date first. */
export const DEFAULT_SORT = { accessor: 'validationDate', direction: 'desc' as const };

/** Filter summary text for the header. */
export function buildFilterSummary(
  reviewerName: string,
  startDate: string | undefined,
  endDate: string | undefined,
): string {
  const parts = [`${t.filterReviewerLabel}: ${reviewerName}`];
  if (startDate) parts.push(`${t.dateDelimiter} ${formatDate(startDate)}`);
  if (endDate) parts.push(`${t.dateUntil} ${formatDate(endDate)}`);
  return parts.join(' · ');
}

/** Results count text using plural. */
export function resultsCount(count: number): string {
  return `${count} ${plural(count, { one: 'validación', other: 'validaciones' })}`;
}

/** Sort direction labels for accessibility. */
export const SORT_LABELS = {
  asc: t.sortAsc,
  desc: t.sortDesc,
} as const;

/** Builds legend items for the segmented bar chart. */
export function buildDecisionLegend(
  rows: readonly Rep03Result[],
): { label: string; value: number; percentage: number; color: string; key: string }[] {
  const total = rows.length;
  const approved = rows.filter((r) => r.decision === 'APPROVED').length;
  const rejected = rows.filter((r) => r.decision === 'REJECTED').length;

  return [
    {
      key: 'approved',
      label: t.decisions.approved,
      value: approved,
      percentage: total > 0 ? Math.round((approved / total) * 100) : 0,
      color: 'var(--color-success)',
    },
    {
      key: 'rejected',
      label: t.decisions.rejected,
      value: rejected,
      percentage: total > 0 ? Math.round((rejected / total) * 100) : 0,
      color: 'var(--color-error)',
    },
  ];
}

/** Builds the results header label: "14 validaciones de Ana Lorente". */
export function buildResultsHeaderLabel(count: number, reviewerName: string): string {
  return `${count} ${plural(count, { one: 'validación', other: 'validaciones' })} de ${reviewerName}`;
}