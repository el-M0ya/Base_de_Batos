import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { RoutineStatusBadge } from './RoutineStatusBadge';

describe('RoutineStatusBadge', () => {
  it.each([
    ['APPROVED', 'Aprobada', 'success'],
    ['PENDING_REVIEW', 'Pendiente de revisión', 'info'],
    ['REJECTED', 'Rechazada', 'error'],
    ['DRAFT', 'Borrador', 'neutral'],
    ['REPLACED', 'Sustituida', 'neutral'],
  ] as const)('writes %s as "%s" with the %s tone', (status, label, tone) => {
    const { container } = renderWithProviders(<RoutineStatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector('.square')).toHaveClass(tone);
  });
});
