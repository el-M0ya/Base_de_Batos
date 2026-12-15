import { describe, expect, it } from 'vitest';
import { buildAdjustmentRequest } from '../../../test/fixtures/adjustments';
import { newestFirst } from './adjustmentListOrder';

describe('newestFirst', () => {
  it('orders requests from the newest date to the oldest without changing the input', () => {
    const old = buildAdjustmentRequest({ id: 'old', requestDate: '2026-10-02' });
    const latest = buildAdjustmentRequest({ id: 'latest', requestDate: '2026-11-28' });
    const middle = buildAdjustmentRequest({ id: 'middle', requestDate: '2026-11-10' });
    const requests = [old, latest, middle];

    expect(newestFirst(requests).map((request) => request.id)).toEqual(['latest', 'middle', 'old']);
    expect(requests.map((request) => request.id)).toEqual(['old', 'latest', 'middle']);
  });
});
