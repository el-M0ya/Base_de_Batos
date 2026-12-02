import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../shared/types/roles';
import { render, screen } from '../../test/test-utils';
import { AssignedAdjustmentsPage } from './AssignedAdjustmentsPage';
import { ClientAdjustmentsPage } from './ClientAdjustmentsPage';

const session = vi.hoisted(() => ({ user: null as AuthenticatedUser | null }));

vi.mock('../../shared/auth/useAuth', () => ({ useAuth: () => session }));
// The pages only pass the session id down; the views have their own tests.
vi.mock('./ClientAdjustmentsView', () => ({
  ClientAdjustmentsView: ({ clientId }: { clientId: string }) => <p>client:{clientId}</p>,
}));
vi.mock('./AssignedAdjustmentsView', () => ({
  AssignedAdjustmentsView: ({ trainerId }: { trainerId: string }) => <p>trainer:{trainerId}</p>,
}));

beforeEach(() => {
  session.user = null;
});

describe('adjustment pages', () => {
  it('pass the authenticated user id to their views', () => {
    session.user = {
      id: 'user-1',
      email: 'demo@forjafit.demo',
      role: 'client',
      capabilities: { can_generate: false, can_validate: false },
    };

    render(
      <>
        <ClientAdjustmentsPage />
        <AssignedAdjustmentsPage />
      </>,
    );

    expect(screen.getByText('client:user-1')).toBeInTheDocument();
    expect(screen.getByText('trainer:user-1')).toBeInTheDocument();
  });

  it('render nothing without a session', () => {
    const { container } = render(
      <>
        <ClientAdjustmentsPage />
        <AssignedAdjustmentsPage />
      </>,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
