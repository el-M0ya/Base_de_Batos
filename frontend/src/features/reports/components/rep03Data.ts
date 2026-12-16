import type { Rep03Result } from '../api/types';

/** Groups REP-03 rows by decision for chart rendering. */
export function rep03ChartData(rows: Rep03Result[]): Array<{ label: string; value: number }> {
  const counts = rows.reduce(
    (acc, row) => {
      const key = row.decision;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return Object.entries(counts).map(([decision, value]) => ({
    label: decision,
    value,
  }));
}
