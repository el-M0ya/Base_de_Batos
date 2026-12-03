import { describe, expect, it } from 'vitest';
import { buildAdjustmentRequest, buildResolvedRequest } from '../../../test/fixtures/adjustments';
import { renderWithProviders, screen, within } from '../../../test/test-utils';
import { AdjustmentSummary } from './AdjustmentSummary';

/** Returns the number shown next to a card label. */
function countOf(label: string): string | null | undefined {
  const summary = screen.getByLabelText('Resumen de solicitudes');
  return within(summary).getByText(label).nextElementSibling?.textContent;
}

describe('AdjustmentSummary', () => {
  it('counts the total, the open requests (pending or in progress) and the resolved ones', () => {
    renderWithProviders(
      <AdjustmentSummary
        requests={[
          buildAdjustmentRequest({ id: '1', status: 'PENDING' }),
          buildAdjustmentRequest({ id: '2', status: 'IN_PROGRESS' }),
          buildAdjustmentRequest({ id: '3', status: 'CANCELLED' }),
          buildResolvedRequest(),
        ]}
      />,
    );

    expect(countOf('Total')).toBe('4');
    expect(countOf('Pendientes')).toBe('2');
    expect(countOf('Resueltas')).toBe('1');
  });

  it('shows zeros when there are no requests', () => {
    renderWithProviders(<AdjustmentSummary requests={[]} />);

    expect(countOf('Total')).toBe('0');
    expect(countOf('Pendientes')).toBe('0');
  });
});
