import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { AdjustmentStatusBadge } from './AdjustmentStatusBadge';

describe('AdjustmentStatusBadge', () => {
  it.each([
    ['PENDING', 'Pendiente', 'warning'],
    ['IN_PROGRESS', 'En curso', 'info'],
    ['RESOLVED', 'Resuelta', 'success'],
    ['CANCELLED', 'Cancelada', 'neutral'],
  ] as const)('writes %s as «%s» with the %s tone', (status, label, tone) => {
    const { container } = renderWithProviders(<AdjustmentStatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector('.square')).toHaveClass(tone);
  });

  it('draws a bigger icon square when it is large', () => {
    const { container } = renderWithProviders(
      <AdjustmentStatusBadge status="PENDING" size="large" />,
    );

    expect(container.querySelector('.square')).toHaveClass('large');
  });
});
