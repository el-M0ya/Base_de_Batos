import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthorizedRoutinePrograms } from './useAuthorizedRoutinePrograms';

const mocks = vi.hoisted(() => ({ listAuthorizedPrograms: vi.fn() }));

vi.mock('../api/routinesApiSelector', () => ({
  getRoutineApi: () => ({ listAuthorizedPrograms: mocks.listAuthorizedPrograms }),
}));

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  queryClient = new QueryClient();
  mocks.listAuthorizedPrograms.mockReset();
});

describe('useAuthorizedRoutinePrograms', () => {
  it('shares one request between the screens that read the programs', async () => {
    mocks.listAuthorizedPrograms.mockResolvedValue([{ id: 1, name: 'Fuerza', canGenerate: true }]);

    const first = renderHook(() => useAuthorizedRoutinePrograms(), { wrapper });
    const second = renderHook(() => useAuthorizedRoutinePrograms(), { wrapper });

    await waitFor(() => expect(first.result.current.data?.[0]?.name).toBe('Fuerza'));
    await waitFor(() => expect(second.result.current.data?.[0]?.name).toBe('Fuerza'));
    expect(mocks.listAuthorizedPrograms).toHaveBeenCalledOnce();
  });
});
