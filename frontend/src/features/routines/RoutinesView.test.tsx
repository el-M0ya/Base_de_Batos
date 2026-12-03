import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { AuthenticatedUser } from '../../shared/types/roles';
import type { RoutineSummary } from '../../shared/types/routine';
import { RoutinesView } from './RoutinesView';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRoutines: vi.fn(),
  exportToPdf: vi.fn(),
}));

vi.mock('../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('./useRoutines', () => ({
  useRoutines: mocks.useRoutines,
}));
vi.mock('../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../shared/components/DataTable/DataTable', () => ({
  DataTable: ({
    data,
    loading,
  }: {
    data: unknown[];
    loading?: boolean;
  }) => {
    if (loading) {
      return <div data-testid="routine-table-loading" role="status" aria-label="Cargando…" />;
    }
    if (data.length === 0) {
      return <div data-testid="routine-table-empty">No hay datos disponibles</div>;
    }
    return (
      <div data-testid="routine-table">
        {data.map((row) => {
          const r = row as { id: number };
          return <div key={String(r.id)}>{String(r.id)}</div>;
        })}
      </div>
    );
  },
}));
vi.mock('../../shared/components/ExportPdfButton', () => ({
  ExportPdfButton: ({
    getExport,
    disabled,
  }: {
    getExport: () => unknown;
    disabled?: boolean;
  }) => (
    <button
      data-testid="export-pdf"
      disabled={disabled}
      onClick={() => void getExport()}
    >
      Exportar PDF
    </button>
  ),
}));

const routine: RoutineSummary = {
  id: 1001,
  idWorkoutProgram: 1,
  idTrainerCreator: 10,
  creationDate: '2026-11-25',
  status: 'PENDING_REVIEW',
};

const trainer = (
  id: string,
  role: AuthenticatedUser['role'] = 'trainer',
): AuthenticatedUser => ({
  id,
  email: `${id}@example.com`,
  role,
  capabilities: { can_generate: true, can_validate: false },
});

const queryState = {
  data: [routine],
  isLoading: false,
  error: null as Error | null,
};

beforeEach(() => {
  queryState.data = [routine];
  queryState.isLoading = false;
  queryState.error = null;
  mocks.exportToPdf.mockReset();
  mocks.exportToPdf.mockResolvedValue(undefined);
});

function renderView(user: AuthenticatedUser | null = trainer('trainer-1')) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useRoutines.mockReturnValue(queryState);
  return render(<RoutinesView />);
}

describe('RoutinesView', () => {
  it('renders the routine list', () => {
    renderView();
    expect(screen.getByTestId('routine-table')).toHaveTextContent('1001');
  });

  it('shows loading state', () => {
    queryState.isLoading = true;
    renderView();
    expect(screen.getByTestId('routine-table-loading')).toBeInTheDocument();
  });

  it('shows empty state when there are no routines', () => {
    queryState.data = [];
    renderView();
    expect(screen.getByTestId('routine-table-empty')).toBeInTheDocument();
  });

  it('shows error when loading fails', () => {
    queryState.error = new Error('No se pudo cargar la rutina.');
    queryState.data = [];
    renderView();
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar la rutina.');
  });

  it('disables export when there are no routines', () => {
    queryState.data = [];
    renderView();
    expect(screen.getByTestId('export-pdf')).toBeDisabled();
  });
});
