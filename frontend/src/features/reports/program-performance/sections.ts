/** The three sections of REP-06, in tab order. */
export const PERFORMANCE_SECTIONS = ['correlation', 'abandonment', 'adjustments'] as const;

/** One section of REP-06 (RF-40, RF-41, RF-42). */
export type PerformanceSection = (typeof PERFORMANCE_SECTIONS)[number];

/** Section named by `?section=`, or the first one when missing or unknown. */
export function parseSection(value: string | null): PerformanceSection {
  return PERFORMANCE_SECTIONS.find((section) => section === value) ?? 'correlation';
}
