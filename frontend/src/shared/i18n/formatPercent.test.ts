import { describe, expect, it } from 'vitest';
import { formatPercent } from './formatPercent';

describe('formatPercent', () => {
  it('rounds fractions to whole Spanish percentages', () => {
    expect(formatPercent(0.75)).toBe('75\u00a0%');
    expect(formatPercent(0.666)).toBe('67\u00a0%');
    expect(formatPercent(0)).toBe('0\u00a0%');
  });

  it('shows the empty value when there is no rate', () => {
    expect(formatPercent(null)).toBe('—');
  });
});
