/**
 * Spanish comparison that ignores case and accents ("Álvaro" next to
 * "Alberto") and reads digits as numbers ("Sede 2" before "Sede 10").
 *
 * @remarks
 * Created once and reused: building an `Intl.Collator` is relatively costly.
 */
const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/**
 * Returns a new array sorted A–Z by a text of each item, e.g. its name.
 *
 * @remarks
 * The sort is stable: items with the same text keep their original order.
 *
 * @example
 * ```ts
 * sortAlphabetically(sites, (site) => site.name);
 * ```
 *
 * @template T - Type of each item.
 * @param items - Items to sort (not modified).
 * @param textOf - Text to compare for each item.
 * @returns The sorted copy.
 */
export function sortAlphabetically<T>(items: readonly T[], textOf: (item: T) => string): T[] {
  return [...items].sort((a, b) => collator.compare(textOf(a), textOf(b)));
}
