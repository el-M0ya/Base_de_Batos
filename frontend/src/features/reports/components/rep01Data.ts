import type { Rep01Result } from '../api/types';
import type { ChartDatum } from './ChartPanel';

/** Groups returned REP-01 rows exclusively by their received intensity value. */
export function groupRep01ByIntensity(rows: readonly Rep01Result[]): ChartDatum[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.intensityLevel, (counts.get(row.intensityLevel) ?? 0) + 1);
  }
  return [...counts].map(([label, value]) => ({ label, value }));
}
