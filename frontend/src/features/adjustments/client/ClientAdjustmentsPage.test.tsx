import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../shared/types/roles';
import { render, screen } from '../../../test/test-utils';
import { ClientAdjustmentsPage } from './ClientAdjustmentsPage';

const session = vi.hoisted(() => ({ user: null as AuthenticatedUser | null }));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: () => session }));
// The page only passes the session id down; the view has its own tests.
vi.mock('./ClientAdjustmentsView', () => ({
  ClientAdjustmentsView: ({ clientId }: { clientId: string }) => <p>client:{clientId}</p>,
}));

beforeEach(() => {
  session.user = null;
});

describe('ClientAdjustmentsPage', () => {
  it('passes the authenticated client id to the view', () => {
    session.user = {
      id: 'user-1',
      email: 'client@forjafit.demo',
      role: 'client',
      capabilities: { can_generate: false, can_validate: false },
    };

    render(<ClientAdjustmentsPage />);

    expect(screen.getByText('client:user-1')).toBeInTheDocument();
  });

  it('renders nothing without a session', () => {
    const { container } = render(<ClientAdjustmentsPage />);

    expect(container).toBeEmptyDOMElement();
  });
});
