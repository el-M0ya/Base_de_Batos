import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../shared/types/roles';
import { render, screen } from '../../../test/test-utils';
import { AssignedAdjustmentsPage } from './AssignedAdjustmentsPage';

const session = vi.hoisted(() => ({ user: null as AuthenticatedUser | null }));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: () => session }));
// The page only passes the session id down; the view has its own tests.
vi.mock('./AssignedAdjustmentsView', () => ({
  AssignedAdjustmentsView: ({ trainerId }: { trainerId: string }) => <p>trainer:{trainerId}</p>,
}));

beforeEach(() => {
  session.user = null;
});

describe('AssignedAdjustmentsPage', () => {
  it('passes the authenticated trainer id to the view', () => {
    session.user = {
      id: 'user-2',
      email: 'trainer@forjafit.demo',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    };

    render(<AssignedAdjustmentsPage />);

    expect(screen.getByText('trainer:user-2')).toBeInTheDocument();
  });

  it('renders nothing without a session', () => {
    const { container } = render(<AssignedAdjustmentsPage />);

    expect(container).toBeEmptyDOMElement();
  });
});
