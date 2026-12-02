import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';

describe('AdjustmentStatusBadge', () => {
  it.each([
    ['PENDING', 'Pendiente', 'pending'],
    ['IN_PROGRESS', 'En curso', 'inProgress'],
    ['RESOLVED', 'Resuelta', 'resolved'],
    ['CANCELLED', 'Cancelada', 'cancelled'],
  ] as const)('writes %s as «%s» with its color', (status, label, className) => {
    renderWithProviders(<AdjustmentStatusBadge status={status} />);

    expect(screen.getByText(label)).toHaveClass('badge', className);
  });
});
