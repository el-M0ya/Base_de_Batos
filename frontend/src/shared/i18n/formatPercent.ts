import { messages } from './messages';

// Created once and reused: building a NumberFormat object is relatively costly.
const percentFormat = new Intl.NumberFormat('es', { style: 'percent', maximumFractionDigits: 0 });

/**
 * Formats a fraction as a whole Spanish percentage (0.75 → "75 %").
 *
 * @param value - Fraction from 0 to 1, or `null` when there is no data.
 * @returns The percentage, or the empty value for `null`.
 */
export function formatPercent(value: number | null): string {
  return value === null ? messages.common.emptyValue : percentFormat.format(value);
}
