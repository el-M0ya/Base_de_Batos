import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import { ProgramReportFilters, ReviewerReportFilters } from './ReportFilters';
import { validateReportDateRange } from './reportDateRange';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useAdminReportOptions: vi.fn(),
  useTrainerReportPrograms: vi.fn(),
}));

vi.mock('../../../shared/auth/useAuth', () => ({ useAuth: mocks.useAuth }));
vi.mock('../api/useReportOptions', () => ({
  useAdminReportOptions: mocks.useAdminReportOptions,
  useTrainerReportPrograms: mocks.useTrainerReportPrograms,
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      {children}
    </QueryClientProvider>
  );
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAuth.mockReturnValue({
    user: { id: '7', email: 'chief@forjafit.demo', role: 'administrator', capabilities: {} },
  });
  mocks.useAdminReportOptions.mockReturnValue({
    data: {
      trainers: [
        { id: '7', name: 'Marcos García', email: 'trainer@forjafit.demo' },
        { id: '8', name: 'Ana Lorente', email: 'chief@forjafit.demo' },
      ],
      clients: [],
      programs: [
        { id: '1', name: 'Fuerza general' },
        { id: '2', name: 'Movilidad y control articular' },
      ],
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
  mocks.useTrainerReportPrograms.mockReturnValue({
    data: [
      { id: 11, name: 'Fuerza', canGenerate: true },
      { id: 10, name: 'Movilidad', canGenerate: false },
    ],
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  });
});

describe('validateReportDateRange', () => {
  it('allows both dates to be omitted', () => {
    expect(validateReportDateRange('', '')).toEqual({});
  });

  it('rejects an inverted inclusive interval', () => {
    expect(validateReportDateRange('2026-12-31', '2026-12-01')).toEqual({
      endDate: messages.reports.filters.invalidDateRange,
    });
  });

  it('rejects invalid ISO dates', () => {
    expect(validateReportDateRange('2026-02-30', '')).toEqual({
      startDate: messages.reports.filters.invalidStartDate,
    });
  });
});

describe('ProgramReportFilters', () => {
  it('offers administrator programs from the neutral shared directory', async () => {
    const onApply = vi.fn();
    render(<ProgramReportFilters onApply={onApply} />, { wrapper });

    const programSelect = screen.getByLabelText(messages.reports.filters.programLabel);
    expect(
      Array.from((programSelect as HTMLSelectElement).options).map((option) => option.text),
    ).toEqual([
      messages.reports.filters.programPlaceholder,
      'Fuerza general',
      'Movilidad y control articular',
    ]);

    await userEvent.selectOptions(programSelect, '1');
    await userEvent.click(screen.getByRole('button', { name: messages.reports.filters.apply }));

    expect(onApply).toHaveBeenCalledWith({
      programId: 1,
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('offers every authorized trainer program, including validate-only programs', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '2', email: 'trainer@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    mocks.useTrainerReportPrograms.mockReturnValue({
      data: [
        { id: 11, name: 'Fuerza', canGenerate: true },
        { id: 10, name: 'Movilidad', canGenerate: false },
      ],
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    render(<ProgramReportFilters onApply={vi.fn()} />, { wrapper });

    const select = screen.getByLabelText(messages.reports.filters.programLabel);
    expect(Array.from((select as HTMLSelectElement).options).map((option) => option.text)).toEqual([
      messages.reports.filters.programPlaceholder,
      'Fuerza',
      'Movilidad',
    ]);
  });

  it('shows loading and error states for administrator program options', () => {
    mocks.useAdminReportOptions.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isFetching: true,
      refetch: vi.fn(),
    });
    const loading = render(<ProgramReportFilters onApply={vi.fn()} />, { wrapper });
    expect(screen.getByRole('status')).toBeInTheDocument();
    loading.unmount();

    mocks.useAdminReportOptions.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isFetching: false,
      refetch: vi.fn(),
    });
    render(<ProgramReportFilters onApply={vi.fn()} />, { wrapper });
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('does not apply an inverted interval', async () => {
    const onApply = vi.fn();
    render(<ProgramReportFilters onApply={onApply} />, { wrapper });

    const start = screen.getByLabelText(messages.reports.filters.startDateLabel);
    const end = screen.getByLabelText(messages.reports.filters.endDateLabel);
    await userEvent.type(start, '2026-12-31');
    await userEvent.type(end, '2026-12-01');
    await userEvent.click(screen.getByRole('button', { name: messages.reports.filters.apply }));

    expect(screen.getByText(messages.reports.filters.invalidDateRange)).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();
  });
});

describe('ReviewerReportFilters', () => {
  it('allows an administrator to select an active trainer', async () => {
    const onApply = vi.fn();
    render(<ReviewerReportFilters onApply={onApply} />, { wrapper });

    await userEvent.selectOptions(
      screen.getByLabelText(messages.reports.filters.reviewerLabel),
      '8',
    );
    await userEvent.click(screen.getByRole('button', { name: messages.reports.filters.apply }));

    expect(onApply).toHaveBeenCalledWith({
      reviewerId: '8',
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('fixes a trainer to their own id without a reviewer selector', async () => {
    mocks.useAuth.mockReturnValue({
      user: { id: '7', email: 'chief@forjafit.demo', role: 'trainer', capabilities: {} },
    });
    const onApply = vi.fn();
    render(<ReviewerReportFilters onApply={onApply} />, { wrapper });

    expect(screen.queryByLabelText(messages.reports.filters.reviewerLabel)).not.toBeInTheDocument();
    // Now shows a card with label and name, not readonly input with email
    expect(screen.getByText(messages.reports.filters.reviewerFixedLabel)).toBeInTheDocument();
    expect(screen.getByText('Marcos García')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: messages.reports.filters.apply }));

    expect(onApply).toHaveBeenCalledWith({
      reviewerId: '7',
      startDate: undefined,
      endDate: undefined,
    });
  });

  it('does not apply without an administrator reviewer selection', async () => {
    const onApply = vi.fn();
    render(<ReviewerReportFilters onApply={onApply} />, { wrapper });
    await userEvent.click(screen.getByRole('button', { name: messages.reports.filters.apply }));
    expect(onApply).not.toHaveBeenCalled();
  });
});
