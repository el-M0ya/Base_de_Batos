import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../../shared/api/queryClient';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const mocks = vi.hoisted(() => ({
  getRoutineApi: vi.fn(),
  loadAdminReportOptions: vi.fn(),
}));

vi.mock('../../../shared/api/routinesApiSelector', () => ({
  getRoutineApi: mocks.getRoutineApi,
}));
vi.mock('../../../shared/api/adminReportOptions', () => ({
  loadAdminReportOptions: mocks.loadAdminReportOptions,
}));

import { useAdminReportOptions, useTrainerReportPrograms } from './useReportOptions';

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = createQueryClient();
  queryClient.setQueryDefaults(['reports'], { retry: 0 });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadAdminReportOptions.mockResolvedValue({
    trainers: [{ id: '7', name: 'Marcos García', email: 'trainer@forjafit.demo' }],
    programs: [{ id: '11', name: 'Fuerza' }],
  });
});

describe('reports option hooks', () => {
  it('does not import report option hooks from cross-feature modules', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/features/reports/components/ReportFilters.tsx'),
      'utf8',
    );
    expect(source).not.toContain('features/program-access');
    expect(source).not.toContain('features/routine-generation');
    expect(source).not.toContain('../../program-access');
    expect(source).not.toContain('../../routine-generation');
  });
  it('returns every authorized trainer program, including validate-only programs', async () => {
    mocks.getRoutineApi.mockReturnValue({
      listAuthorizedPrograms: vi.fn().mockResolvedValue([
        { id: 11, name: 'Fuerza', canGenerate: true },
        { id: 10, name: 'Movilidad', canGenerate: false },
        { id: 12, name: 'Rehabilitación', canGenerate: undefined },
      ]),
    });

    const query = renderHook(() => useTrainerReportPrograms(), { wrapper });

    await waitFor(() => expect(query.result.current.isSuccess).toBe(true));
    expect(query.result.current.data).toEqual([
      { id: 11, name: 'Fuerza', canGenerate: true },
      { id: 10, name: 'Movilidad', canGenerate: false },
      { id: 12, name: 'Rehabilitación', canGenerate: undefined },
    ]);
  });

  it('loads administrator programs and active trainers without feature imports', async () => {
    const query = renderHook(() => useAdminReportOptions(), { wrapper });

    await waitFor(() => expect(query.result.current.isSuccess).toBe(true));
    expect(query.result.current.data).toEqual({
      trainers: [{ id: '7', name: 'Marcos García', email: 'trainer@forjafit.demo' }],
      programs: [{ id: '11', name: 'Fuerza' }],
    });
  });
});
