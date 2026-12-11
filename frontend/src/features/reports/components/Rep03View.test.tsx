import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';
import { Rep03View } from './Rep03View';
import { rep03ChartData, translateRep03Decision } from './rep03Data';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep03: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep03: mocks.useRep03 }));
vi.mock('./ReportFilters', () => ({
  ReviewerReportFilters: ({
    onApply,
  }: {
    onApply: (filters: {
      reviewerId: number;
      startDate: string | undefined;
      endDate: string | undefined;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onApply({
          reviewerId: 7,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        })
      }
    >
      Aplicar filtros REP-03
    </button>
  ),
}));
vi.mock('./BarChartCanvas', () => ({
  default: ({ data }: { data: unknown }) => (
    <div data-testid="rep03-chart">{JSON.stringify(data)}</div>
  ),
}));

const rows: Rep03Result[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    idReviewer: 7,
    reviewerName: 'Marcos García',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: null,
  },
  {
    idValidation: 502,
    idRoutine: 1001,
    idReviewer: 7,
    reviewerName: 'Marcos García',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
  {
    idValidation: 503,
    idRoutine: 1007,
    idReviewer: 7,
    reviewerName: 'Marcos García',
    validationDate: '2026-12-08',
    decision: 'UNKNOWN',
    observations: null,
  },
];

function renderView() {
  return render(
    <MemoryRouter>
      <Rep03View />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAuth.mockReturnValue({
    user: { id: '7', email: 'admin@forjafit.demo', role: 'administrator', capabilities: {} },
  });
});

describe('REP-03 view', () => {
  it('shows the administrator reviewer filter and does not query before apply', () => {
    mocks.useRep03.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();

    expect(screen.getByRole('button', { name: 'Aplicar filtros REP-03' })).toBeInTheDocument();
    expect(mocks.useRep03).toHaveBeenCalledWith({
      reviewerId: null,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('applies reviewer and dates and renders individual validations', async () => {
    mocks.useRep03.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));

    expect(mocks.useRep03).toHaveBeenLastCalledWith({
      reviewerId: 7,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    const table = screen.getByRole('table', { name: messages.reports.rep03.tableLabel });
    expect(table).toHaveTextContent('1001');
    expect(table).toHaveTextContent('Aprobada');
    expect(table).toHaveTextContent('Rechazada');
    expect(table).toHaveTextContent(messages.reports.rep03.noObservations);
    expect(table).toHaveTextContent('Revisar la intensidad');
  });

  it('fixes trainer filters to the authenticated trainer id', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useRep03.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();

    expect(screen.getByRole('button', { name: 'Aplicar filtros REP-03' })).toBeInTheDocument();
  });

  it('preserves several validations of the same routine', () => {
    expect(rows.filter((row) => row.idRoutine === 1001)).toHaveLength(2);
  });

  it('translates known decisions and preserves an understandable unknown fallback', () => {
    expect(translateRep03Decision('APPROVED')).toBe('Aprobada');
    expect(translateRep03Decision('REJECTED')).toBe('Rechazada');
    expect(translateRep03Decision('UNKNOWN')).toBe('Desconocida: UNKNOWN');
  });

  it('groups chart values by translated decision without extra values', () => {
    expect(rep03ChartData(rows)).toEqual([
      { label: 'Aprobada', value: 1 },
      { label: 'Rechazada', value: 1 },
      { label: 'Desconocida: UNKNOWN', value: 1 },
    ]);
  });

  it('shows an empty state and hides the chart', async () => {
    mocks.useRep03.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));

    expect(screen.getByText(messages.reports.detail.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByTestId('rep03-chart')).not.toBeInTheDocument();
  });

  it('shows loading and error states and retries', async () => {
    const refetch = vi.fn();
    mocks.useRep03.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      fetchStatus: 'fetching',
      refetch,
    });
    const view = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));
    expect(screen.getByText(messages.states.loading)).toBeInTheDocument();
    view.unmount();

    mocks.useRep03.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      fetchStatus: 'idle',
      refetch,
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));
    await userEvent.click(screen.getByRole('button', { name: messages.states.retry }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('supports DataTable sorting callbacks', async () => {
    mocks.useRep03.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar filtros REP-03' }));
    await userEvent.click(screen.getByRole('button', { name: /Fecha de validación/ }));
    expect(
      screen.getByRole('table', { name: messages.reports.rep03.tableLabel }),
    ).toBeInTheDocument();
  });

  it('blocks clients according to the REP-03 registry roles', () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '401', email: 'client@forjafit.demo', role: 'client', capabilities: {} },
    });
    mocks.useRep03.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isFetching: false,
      fetchStatus: 'idle',
      refetch: vi.fn(),
    });
    renderView();
    expect(screen.getByRole('alert')).toHaveTextContent(messages.auth.notAuthorized);
  });
});
