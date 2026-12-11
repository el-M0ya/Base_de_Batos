import type { Rep02Result } from '../api/types';
import type { ChartDatum } from './ChartPanel';

/** Converts each returned combination to one chart datum without consolidation. */
export function rep02ChartData(rows: readonly Rep02Result[]): ChartDatum[] {
  return rows.map((row) => ({
    label: `${row.exerciseName} — ${row.routineIntensity} — ${row.muscleGroupName}`,
    value: row.usageCount,
  }));
}
