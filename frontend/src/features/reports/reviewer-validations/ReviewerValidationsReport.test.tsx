import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ReviewerValidationsReport } from './ReviewerValidationsReport';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';

const t = messages.reports.rep03;

const mockRows: Rep03Result[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    routineName: 'Fuerza tren superior',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: 'Buena progresión',
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    routineName: 'Resistencia y cardio',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
];

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useRep03: vi.fn(),
  useAdminReportOptions: vi.fn(),
  exportToPdf: vi.fn(),
  captureChartAsPng: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReports', () => ({ useRep03: mocks.useRep03 }));
vi.mock('../api/useReportOptions', () => ({ useAdminReportOptions: mocks.useAdminReportOptions }));
vi.mock('../../../shared/export/exportToPdf', () => ({ exportToPdf: mocks.exportToPdf }));
vi.mock('../../../shared/export/captureChart', () => ({
  captureChartAsPng: mocks.captureChartAsPng,
}));

// Mock the filter component
vi.mock('../../components/ReportFilters', () => ({
  ReviewerReportFilters: ({
    onApply,
  }: {
    onApply: (filters: {
      reviewerId: string;
      startDate: string | undefined;
      endDate: string | undefined;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onApply({
          reviewerId: 'user-chief@forjafit.demo',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
        })
      }
    >
      {messages.reports.filters.apply}
    </button>
  ),
}));

/**
 * Renders the report with pre-applied filters to test the ready state directly.
 * This avoids the async auto-apply logic which is tested separately.
 */
function renderReportReady(
  user: { role: string; id: string; capabilities: { can_validate: boolean } } | null,
) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useRep03.mockReturnValue({
    data: mockRows,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
  mocks.useAdminReportOptions.mockReturnValue({
    data: {
      trainers: [
        { id: 'user-trainer@forjafit.demo', name: 'Marcos García', email: 'trainer@forjafit.demo' },
        { id: 'user-chief@forjafit.demo', name: 'Ana Lorente', email: 'chief@forjafit.demo' },
      ],
      programs: [],
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
  mocks.captureChartAsPng.mockResolvedValue('data:image/png;base64,mock');

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/reports/rep-03']}>
        <Routes>
          <Route path="/" element={<div />} />
          <Route path="/reports/rep-03" element={<ReviewerValidationsReport />} />
          <Route path="/routines/:id" element={<div>Routine Detail</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/**
 * Renders the report for a trainer without can_validate (tests the early return).
 */
function renderReportNoValidate(
  user: { role: string; id: string; capabilities: { can_validate: boolean } } | null,
) {
  mocks.useAuth.mockReturnValue({ user });
  mocks.useRep03.mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
  mocks.useAdminReportOptions.mockReturnValue({
    data: {
      trainers: [],
      programs: [],
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/reports/rep-03']}>
        <Routes>
          <Route path="/" element={<div />} />
          <Route path="/reports/rep-03" element={<ReviewerValidationsReport />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ReviewerValidationsReport', () => {
  describe('admin user', () => {
    it('shows results when query returns data', async () => {
      renderReportReady({
        role: 'administrator',
        id: 'user-admin@forjafit.demo',
        capabilities: { can_validate: false },
      });
      await waitFor(() => {
        expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
      });
      const firstRow = mockRows[0];
      const secondRow = mockRows[1];
      if (firstRow && secondRow && firstRow.routineName && secondRow.routineName) {
        expect(screen.getByText(firstRow.routineName)).toBeInTheDocument();
        expect(screen.getByText(secondRow.routineName)).toBeInTheDocument();
      }
    });

    it('shows summary tiles', async () => {
      renderReportReady({
        role: 'administrator',
        id: 'user-admin@forjafit.demo',
        capabilities: { can_validate: false },
      });
      await waitFor(() => {
        expect(screen.getByText(t.tiles.totalValidations)).toBeInTheDocument();
        // Approved count and rejected count both appear (also in legend)
        expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(2);
        expect(screen.getByText(t.tiles.approvalRate)).toBeInTheDocument();
      });
    });

    it('shows segmented bar chart', async () => {
      renderReportReady({
        role: 'administrator',
        id: 'user-admin@forjafit.demo',
        capabilities: { can_validate: false },
      });
      await waitFor(() => {
        const aprobadaItems = screen.getAllByText(t.decisions.approved);
        const rechazadaItems = screen.getAllByText(t.decisions.rejected);
        expect(aprobadaItems.length).toBeGreaterThanOrEqual(1);
        expect(rechazadaItems.length).toBeGreaterThanOrEqual(1);
        const oneItems = screen.getAllByText('1');
        expect(oneItems.length).toBeGreaterThanOrEqual(2);
      });
    });
  });

  describe('trainer with can_validate (room chief)', () => {
    it('shows results when query returns data', async () => {
      renderReportReady({
        role: 'trainer',
        id: 'user-chief@forjafit.demo',
        capabilities: { can_validate: true },
      });
      await waitFor(() => {
        expect(screen.getByText(/2 validaciones de Ana Lorente/)).toBeInTheDocument();
      });
    });

    it('does not show "Ver rutina" link', async () => {
      renderReportReady({
        role: 'trainer',
        id: 'user-chief@forjafit.demo',
        capabilities: { can_validate: true },
      });
      await waitFor(() => {
        const firstRow = mockRows[0];
        if (firstRow) {
          expect(
            screen.queryByRole('link', { name: t.viewRoutineAria(firstRow.idRoutine) }),
          ).not.toBeInTheDocument();
        }
      });
    });
  });

  describe('trainer without can_validate', () => {
    it('shows explanatory state instead of results', () => {
      renderReportNoValidate({
        role: 'trainer',
        id: 'user-trainer@forjafit.demo',
        capabilities: { can_validate: false },
      });
      expect(screen.getByText(t.trainerNoValidatePermissionTitle)).toBeInTheDocument();
      expect(screen.getByText(t.trainerNoValidatePermissionDescription)).toBeInTheDocument();
    });

    it('does not send query with reviewerId', () => {
      renderReportNoValidate({
        role: 'trainer',
        id: 'user-trainer@forjafit.demo',
        capabilities: { can_validate: false },
      });
      expect(mocks.useRep03).toHaveBeenCalledWith(expect.objectContaining({ reviewerId: '' }));
    });
  });

  describe('unauthorized user', () => {
    it('blocks client', () => {
      renderReportNoValidate({
        role: 'client',
        id: 'user-client@forjafit.demo',
        capabilities: { can_validate: false },
      });
      expect(screen.getByText(messages.auth.notAuthorized)).toBeInTheDocument();
    });
  });
});
