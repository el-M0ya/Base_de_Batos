import type { Rep03Result } from '../api/types';
import { messages } from '../../../shared/i18n/messages';
import type { ChartDatum } from './ChartPanel';

const t = messages.reports.rep03;

/** Returns the Spanish label for a validation decision. */
export function translateRep03Decision(decision: string): string {
  if (decision === 'APPROVED') return t.decisions.approved;
  if (decision === 'REJECTED') return t.decisions.rejected;
  return t.decisions.unknown(decision);
}

/** Groups validation events by their translated decision. */
export function rep03ChartData(rows: readonly Rep03Result[]): ChartDatum[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = translateRep03Decision(row.decision);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, value]) => ({ label, value }));
}
