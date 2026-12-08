import { describe, expect, it } from 'vitest';
import { isIsoDate, todayIsoDate } from './isoDate';

describe('isIsoDate', () => {
  it.each(['2026-12-04', '2028-02-29'])('accepts the calendar date %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each(['', '2026-2-4', '04/12/2026', '2026-02-30', '2027-02-29', '2026-13-01'])(
    'rejects %j',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});

describe('todayIsoDate', () => {
  it('uses the local calendar day with zero padding', () => {
    // 23:30 local time: in UTC-5 `toISOString()` would already say the 5th.
    expect(todayIsoDate(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04');
    expect(todayIsoDate(new Date(2026, 0, 9))).toBe('2026-01-09');
  });
});
