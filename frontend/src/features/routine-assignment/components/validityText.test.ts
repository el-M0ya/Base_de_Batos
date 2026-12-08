import { describe, expect, it } from 'vitest';
import { formatDate } from '../../../shared/i18n/formatDate';
import { validityText } from './validityText';

describe('validityText', () => {
  it('writes both ends of a closed period', () => {
    expect(validityText('2026-11-25', '2027-12-31')).toBe(
      `${formatDate('2026-11-25')} – ${formatDate('2027-12-31')}`,
    );
  });

  it('writes "Desde" when the assignment has no end', () => {
    expect(validityText('2026-11-25', null)).toBe(`Desde ${formatDate('2026-11-25')}`);
  });
});
