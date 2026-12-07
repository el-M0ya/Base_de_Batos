import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen } from '../../../test/test-utils';
import { RoutineStatusBadge } from './RoutineStatusBadge';

describe('RoutineStatusBadge', () => {
  it.each([
    ['APPROVED', 'Aprobada'],
    ['PENDING_REVIEW', 'Pendiente de revisión'],
    ['REJECTED', 'Rechazada'],
    ['DRAFT', 'Borrador'],
    ['REPLACED', 'Sustituida'],
  ] as const)('writes the %s status as "%s"', (status, label) => {
    renderWithProviders(<RoutineStatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
