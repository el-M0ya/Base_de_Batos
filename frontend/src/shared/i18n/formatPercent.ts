import { intlLocale } from './locale';
import { messages } from './messages';

// Created once and reused: building a NumberFormat object is relatively costly.
const percentFormat = new Intl.NumberFormat(intlLocale, {
  style: 'percent',
  maximumFractionDigits: 0,
});

/**
 * Formats a fraction as a whole percentage in the interface language
 * (0.75 → "75 %" in Spanish, "75%" in English).
 *
 * @param value - Fraction from 0 to 1, or `null` when there is no data.
 * @returns The percentage, or the empty value for `null`.
 */
export function formatPercent(value: number | null): string {
  return value === null ? messages.common.emptyValue : percentFormat.format(value);
}
