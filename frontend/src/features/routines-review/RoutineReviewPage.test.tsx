import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { AuthenticatedUser } from '../../shared/types/roles';
import type { RoutineSummary } from '../../shared/types/routine';
import { RoutineReviewPage } from './RoutineReviewPage';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useAccountNames: vi.fn(),
  usePendingReviews: vi.fn(),
  useReviewRoutine: vi.fn(),
}));

vi.mock('../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../../shared/hooks/useAccountNames', () => ({ useAccountNames: mocks.useAccountNames }));
vi.mock('../../shared/hooks/useAuthorizedRoutinePrograms', () => ({
  useAuthorizedRoutinePrograms: () => ({ data: [{ id: 1, name: 'Fuerza', canGenerate: false }] }),
}));
vi.mock('./api/useRoutineReview', () => ({
  usePendingReviews: mocks.usePendingReviews,
  useReviewRoutine: mocks.useReviewRoutine,
}));
vi.mock('../../shared/components/feedback/Modal', () => ({
  Modal: ({ isOpen, children }: { isOpen: boolean; children: ReactNode }) =>
    isOpen ? <div data-testid="review-modal">{children}</div> : null,
}));
vi.mock('../../shared/components/forms/TextArea', () => ({
  TextArea: ({
    label,
    value,
    onChange,
    error,
    rows,
  }: {
    label: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    error?: string;
    rows?: number;
  }) => (
    <div data-testid="observations-field">
      <label>{label}</label>
      <textarea data-testid="observations-input" value={value} onChange={onChange} rows={rows} />
      {error && <span data-testid="observations-error">{error}</span>}
    </div>
  ),
}));
vi.mock('../../shared/components/forms/Button', () => ({
  Button: ({
    children,
    onClick,
    disabled,
    variant,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    variant?: string;
  }) => (
    <button
      data-testid={`button-${String(children)}`}
      disabled={disabled}
      onClick={onClick}
      data-variant={variant ?? ''}
    >
      {children}
    </button>
  ),
}));
vi.mock('../../shared/components/feedback/Alert', () => ({
  Alert: ({ children }: { children: React.ReactNode }) => <div role="alert">{children}</div>,
}));

const routine: RoutineSummary = {
  id: 1001,
  name: 'Rutina demo 1001',
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
};

const reviewer = (): AuthenticatedUser => ({
  id: 'reviewer-1',
  email: 'reviewer@example.com',
  role: 'trainer',
  capabilities: { can_generate: false, can_validate: true },
});

const queryState = {
  data: [routine],
  isLoading: false,
  error: null as Error | null,
};

const mutationState = {
  error: null as Error | null,
  isPending: false,
  mutateAsync: vi.fn().mockResolvedValue(undefined),
  reset: vi.fn(),
};

beforeEach(() => {
  queryState.data = [routine];
  queryState.isLoading = false;
  queryState.error = null;
  mutationState.error = null;
  mutationState.isPending = false;
  mutationState.mutateAsync.mockReset();
});

function renderView(user: AuthenticatedUser | null = reviewer()) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useAccountNames.mockReturnValue(new Map([[10, 'Laura Pérez']]));
  mocks.usePendingReviews.mockReturnValue(queryState);
  mocks.useReviewRoutine.mockReturnValue(mutationState);
  return render(
    <MemoryRouter>
      <RoutineReviewPage />
    </MemoryRouter>,
  );
}

describe('RoutineReviewPage', () => {
  it('renders the pending reviews list', () => {
    renderView();
    expect(screen.getByText('Revisión de rutinas')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Rutinas pendientes de revisión' })).toHaveTextContent(
      'Rutina demo 1001',
    );
    expect(screen.getByText('Fuerza')).toBeInTheDocument();
    expect(screen.getByText(/Creada por Laura Pérez/)).toBeInTheDocument();
    expect(screen.queryByText(/Entrenador #10/)).not.toBeInTheDocument();
    expect(mocks.useAccountNames).toHaveBeenCalledWith([10]);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the Entrenamiento label and the date, without a status badge on the cards', () => {
    renderView();

    expect(screen.getByText('Entrenamiento')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Rutinas pendientes de revisión' });
    expect(within(list).queryByText('Pendiente de revisión')).not.toBeInTheDocument();
    expect(screen.getByText('Creada el 25 nov 2026')).toBeInTheDocument();
  });

  it('shows the summary cards with the colors of the status badges', () => {
    renderView();

    const summary = within(screen.getByLabelText('Resumen de revisiones'));
    const card = (label: string) => summary.getByText(label).parentElement;
    expect(summary.getByText('Pendientes').nextElementSibling?.textContent).toBe('1');
    expect(card('Pendientes')).toHaveClass('info');
    expect(card('Aprobadas')).toHaveClass('success');
    expect(card('Observadas')).toHaveClass('error');
    expect(summary.queryByText('Nueva generación')).not.toBeInTheDocument();
  });

  it('shows forbidden when user cannot validate', () => {
    const user = {
      ...reviewer(),
      capabilities: { can_generate: false, can_validate: false },
    };
    renderView(user);
    expect(screen.getByText('No tienes permiso para revisar esta rutina.')).toBeInTheDocument();
  });

  it('opens the decision modal when clicking audit', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Auditar rutina' }));
    expect(screen.getByTestId('review-modal')).toBeInTheDocument();
  });

  it('requires observations when rejecting', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Auditar rutina' }));

    await user.click(screen.getByText('Rechazar con observaciones'));
    expect(screen.getByTestId('observations-error')).toBeInTheDocument();

    const submitButton = screen.getByTestId('button-Emitir dictamen y notificar al entrenador');
    expect(submitButton).toBeDisabled();
  });

  it('allows submitting a rejection with observations', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Auditar rutina' }));

    await user.click(screen.getByText('Rechazar con observaciones'));
    const textarea = screen.getByTestId('observations-input');
    await user.clear(textarea);
    await user.type(textarea, 'Observaciones de prueba para rechazo.');

    mutationState.mutateAsync.mockResolvedValue({
      idValidation: 6001,
      idRoutine: 1001,
      idReviewer: 20,
      decision: 'REJECTED',
      validationDate: '2026-11-27',
      observations: 'Observaciones de prueba para rechazo.',
      routineStatus: 'REJECTED',
    } as never);

    await user.click(screen.getByTestId('button-Emitir dictamen y notificar al entrenador'));

    await waitFor(() =>
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 1001,
        input: { decision: 'REJECTED', observations: 'Observaciones de prueba para rechazo.' },
      }),
    );
  });

  it('allows submitting an approval without observations', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'Auditar rutina' }));

    mutationState.mutateAsync.mockResolvedValue({
      idValidation: 6001,
      idRoutine: 1001,
      idReviewer: 20,
      decision: 'APPROVED',
      validationDate: '2026-11-27',
      routineStatus: 'APPROVED',
    } as never);

    await user.click(screen.getByTestId('button-Emitir dictamen y notificar al entrenador'));

    await waitFor(() =>
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 1001,
        input: { decision: 'APPROVED', observations: '' },
      }),
    );
    expect(
      await screen.findByText('Rutina aprobada. Ya se puede asignar a los clientes.'),
    ).toBeInTheDocument();
    const summary = within(screen.getByLabelText('Resumen de revisiones'));
    expect(summary.getByText('Aprobadas').nextElementSibling?.textContent).toBe('1');
  });

  it('offers no replacement form: reviewers only approve or reject', () => {
    renderView();

    expect(screen.queryByText('Solicitar nueva generación')).not.toBeInTheDocument();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('shows empty state when no pending reviews', () => {
    queryState.data = [];
    renderView();
    expect(
      screen.getByRole('heading', { name: 'No hay rutinas pendientes de revisión' }),
    ).toBeInTheDocument();
  });

  it('shows a loading state while pending reviews load', () => {
    queryState.data = [];
    queryState.isLoading = true;
    renderView();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando rutinas pendientes…');
  });

  it('shows a localized load error instead of a backend message', () => {
    queryState.error = new Error('Internal server error');
    renderView();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las rutinas pendientes.',
    );
    expect(screen.queryByText('Internal server error')).not.toBeInTheDocument();
  });
});
