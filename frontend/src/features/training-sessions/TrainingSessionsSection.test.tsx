import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrainingSession } from './api/types';
import { TrainingSessionsSection } from './TrainingSessionsSection';

const mocks = vi.hoisted(() => ({
  useHistory: vi.fn(),
  useRegister: vi.fn(),
  refetch: vi.fn(),
  mutateAsync: vi.fn(),
}));

vi.mock('./api/useTrainingSessions', () => ({
  useTrainingSessionHistory: mocks.useHistory,
  useRegisterTrainingSession: mocks.useRegister,
}));

const sessions: TrainingSession[] = [
  {
    id: '16',
    assignmentId: '5',
    sessionDate: '2026-12-02',
    startTime: '18:00',
    endTime: '19:00',
    intensityPerceived: 7,
    completed: true,
    observations: 'Terminada sin molestias.',
  },
  {
    id: '17',
    assignmentId: '5',
    sessionDate: '2026-12-09',
    startTime: '19:00',
    endTime: '20:10',
    intensityPerceived: null,
    completed: false,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useHistory.mockReturnValue({
    data: sessions,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: mocks.refetch,
  });
  mocks.useRegister.mockReturnValue({
    mutateAsync: mocks.mutateAsync,
    isPending: false,
    isError: false,
    error: null,
  });
  mocks.mutateAsync.mockResolvedValue(sessions[1]);
});

describe('TrainingSessionsSection', () => {
  it('renders the form and sorts history newest first', () => {
    render(<TrainingSessionsSection assignmentId="5" />);

    expect(screen.getByRole('heading', { name: 'Registrar sesión' })).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha de entrenamiento')).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de inicio')).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de finalización')).toBeInTheDocument();
    expect(screen.getByLabelText('Intensidad percibida')).toBeInTheDocument();
    expect(screen.getByLabelText('Sesión completada')).toBeInTheDocument();

    const list = screen.getByRole('list', { name: 'Historial de sesiones' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('9 dic 2026');
    expect(rows[0]).toHaveTextContent('Incompleta');
    expect(rows[1]).toHaveTextContent('2 dic 2026');
    expect(rows[1]).toHaveTextContent('Completada');
  });

  it('shows field validation errors without registering', async () => {
    const user = userEvent.setup();
    render(<TrainingSessionsSection assignmentId="5" />);

    await user.click(screen.getByRole('button', { name: 'Registrar sesión' }));

    expect(screen.getByText('Selecciona la fecha del entrenamiento.')).toBeInTheDocument();
    expect(screen.getByText('Selecciona la hora de inicio.')).toBeInTheDocument();
    expect(screen.getByText('Selecciona la hora de finalización.')).toBeInTheDocument();
    expect(mocks.mutateAsync).not.toHaveBeenCalled();
  });

  it('registers valid data and shows success confirmation', async () => {
    const user = userEvent.setup();
    render(<TrainingSessionsSection assignmentId="5" />);

    await user.type(screen.getByLabelText('Fecha de entrenamiento'), '2026-12-10');
    await user.type(screen.getByLabelText('Hora de inicio'), '18:00');
    await user.type(screen.getByLabelText('Hora de finalización'), '19:15');
    await user.clear(screen.getByLabelText('Intensidad percibida'));
    await user.type(screen.getByLabelText('Intensidad percibida'), '8');
    await user.click(screen.getByLabelText('Sesión completada'));
    await user.type(screen.getByLabelText('Observaciones opcionales'), ' Buena sesión ');
    await user.click(screen.getByRole('button', { name: 'Registrar sesión' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Sesión registrada correctamente.');
    expect(mocks.mutateAsync).toHaveBeenCalledWith({
      sessionDate: '2026-12-10',
      startTime: '18:00',
      endTime: '19:15',
      intensityPerceived: 8,
      completed: true,
      observations: 'Buena sesión',
    });
  });

  it('shows a server registration error', () => {
    mocks.useRegister.mockReturnValue({
      mutateAsync: mocks.mutateAsync,
      isPending: false,
      isError: true,
      error: new Error('Ya existe una sesión para esta fecha.'),
    });

    render(<TrainingSessionsSection assignmentId="5" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Ya existe una sesión para esta fecha.');
  });

  it('shows loading, empty and retryable history states', () => {
    mocks.useHistory.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: false,
      refetch: mocks.refetch,
    });
    const { rerender } = render(<TrainingSessionsSection assignmentId="5" />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando historial');

    mocks.useHistory.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: mocks.refetch,
    });
    rerender(<TrainingSessionsSection assignmentId="5" />);
    expect(screen.getByText('Aún no hay sesiones registradas')).toBeInTheDocument();

    mocks.useHistory.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      refetch: mocks.refetch,
    });
    rerender(<TrainingSessionsSection assignmentId="5" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('does not register or query when assignmentId is absent', () => {
    render(<TrainingSessionsSection assignmentId={null} />);

    expect(mocks.useHistory).toHaveBeenCalledWith(null);
    expect(mocks.useRegister).toHaveBeenCalledWith(null);
    expect(screen.getByText('No hay una asignación activa disponible')).toBeInTheDocument();
  });

  it('does not expose session controls outside the client route', () => {
    render(<TrainingSessionsSection assignmentId="5" role="trainer" />);

    expect(screen.queryByRole('heading', { name: 'Registrar sesión' })).not.toBeInTheDocument();
  });

  it('shows loading instead of no-assignment while assignments are loading', () => {
    render(<TrainingSessionsSection assignmentId={null} assignmentStatus="loading" />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando asignación activa');
  });

  it('shows an assignment error with retry instead of no-assignment', async () => {
    const retry = vi.fn();
    const user = userEvent.setup();
    render(
      <TrainingSessionsSection
        assignmentId={null}
        assignmentStatus="error"
        onAssignmentRetry={retry}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar la asignación activa');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
