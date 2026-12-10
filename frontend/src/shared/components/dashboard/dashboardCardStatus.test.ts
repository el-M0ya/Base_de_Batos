import { describe, expect, it } from 'vitest';
import { dashboardCardStatus } from './dashboardCardStatus';

const ready = { isPending: false, isError: false };
const pending = { isPending: true, isError: false };
const failed = { isPending: false, isError: true };

describe('dashboardCardStatus', () => {
  it('maps a single query to loading, error or ready', () => {
    expect(dashboardCardStatus(pending)).toBe('loading');
    expect(dashboardCardStatus(failed)).toBe('error');
    expect(dashboardCardStatus(ready)).toBe('ready');
  });

  it('waits for every query and reports any error first', () => {
    expect(dashboardCardStatus(ready, pending)).toBe('loading');
    expect(dashboardCardStatus(pending, failed)).toBe('error');
    expect(dashboardCardStatus(ready, ready)).toBe('ready');
  });
});
