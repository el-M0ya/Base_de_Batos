import { useCallback, useMemo, useState } from 'react';
import { sortRows } from '../../../shared/components/DataTable/sortRows';

/** Sort direction type. */
export type SortDirection = 'asc' | 'desc';

/** Options for useReportSort. */
export interface UseReportSortOptions<T> {
  /** Initial sort accessor. */
  initialAccessor: keyof T;
  /** Initial sort direction. */
  initialDirection?: SortDirection;
  /** Custom sort value getter for semantic sorting (e.g., intensity: LOW < MEDIUM < HIGH). */
  getSortValue?: (item: T, accessor: keyof T) => string | number;
}

/** Return type of useReportSort. */
export interface UseReportSortReturn<T> {
  /** Sorted rows. */
  sortedRows: T[];
  /** Active sort accessor. */
  accessor: keyof T;
  /** Active sort direction. */
  direction: SortDirection;
  /** Set new sort accessor (toggles direction if same accessor). */
  setAccessor: (accessor: keyof T) => void;
  /** Set sort direction explicitly. */
  setDirection: (direction: SortDirection) => void;
  /** Toggle sort direction. */
  toggleDirection: () => void;
}

/**
 * Reusable sort hook for report components.
 *
 * @remarks
 * Uses the existing `sortRows` utility for stable, locale-aware sorting.
 * Supports custom semantic sort values via `getSortValue` for cases like
 * intensity ordering (LOW < MEDIUM < HIGH) that shouldn't rely on
 * alphabetical ordering.
 *
 * @template T - Type of each row.
 * @param rows - Rows to sort.
 * @param options - Sort configuration.
 * @returns Sort state and handlers.
 */
export function useReportSort<T extends object>(
  rows: T[],
  options: UseReportSortOptions<T>,
): UseReportSortReturn<T> {
  const { initialAccessor, initialDirection = 'asc', getSortValue } = options;

  const [accessor, setAccessorState] = useState<keyof T>(initialAccessor);
  const [direction, setDirectionState] = useState<SortDirection>(initialDirection);

  const sortedRows = useMemo(() => {
    if (!getSortValue) {
      return sortRows(rows, accessor, direction);
    }

    // Custom semantic sort using provided getSortValue
    const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

    function isEmptyValue(value: unknown): boolean {
      return value === undefined || value === null || value === '';
    }

    function compare(a: T, b: T): number {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const av = getSortValue!(a, accessor);
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const bv = getSortValue!(b, accessor);
      const aEmpty = isEmptyValue(av);
      const bEmpty = isEmptyValue(bv);

      // Empty values always last, whatever the direction.
      if (aEmpty || bEmpty) {
        return Number(aEmpty) - Number(bEmpty);
      }

      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : collator.compare(String(av), String(bv));
      return direction === 'asc' ? cmp : -cmp;
    }

    // Stable sort: ties fall back to the original index.
    return rows
      .map((row, index) => ({ row, index }))
      .sort((x, y) => compare(x.row, y.row) || x.index - y.index)
      .map(({ row }) => row);
  }, [rows, accessor, direction, getSortValue]);

  /** Change sort accessor; if same, toggle direction. */
  const setAccessor = useCallback(
    (newAccessor: keyof T) => {
      setAccessorState(newAccessor);
      setDirectionState((prev) => (prev === 'asc' && newAccessor === accessor ? 'desc' : 'asc'));
    },
    [accessor],
  );

  const setDirection = useCallback((newDirection: SortDirection) => {
    setDirectionState(newDirection);
  }, []);

  const toggleDirection = useCallback(() => {
    setDirectionState((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  return {
    sortedRows,
    accessor,
    direction,
    setAccessor,
    setDirection,
    toggleDirection,
  };
}
