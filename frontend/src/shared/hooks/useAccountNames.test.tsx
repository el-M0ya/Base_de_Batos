import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAccountNames } from './useAccountNames';

const mocks = vi.hoisted(() => ({ listNames: vi.fn() }));

vi.mock('../api/accountNamesApiSelector', () => ({
  getAccountNamesApi: () => ({ listNames: mocks.listNames }),
}));

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  queryClient = new QueryClient();
  mocks.listNames.mockReset();
});

describe('useAccountNames', () => {
  it('resolves unique ids in one request', async () => {
    mocks.listNames.mockResolvedValue([{ id: 10, name: 'Laura Pérez' }]);

    const { result } = renderHook(() => useAccountNames([20, 10, 10]), { wrapper });

    await waitFor(() => expect(result.current.get(10)).toBe('Laura Pérez'));
    expect(mocks.listNames).toHaveBeenCalledOnce();
    expect(mocks.listNames).toHaveBeenCalledWith([10, 20]);
  });

  it('returns no names when the lookup fails, without retrying', async () => {
    mocks.listNames.mockRejectedValue(new Error('Not found'));

    const { result } = renderHook(() => useAccountNames([10]), { wrapper });

    await waitFor(() => expect(mocks.listNames).toHaveBeenCalledOnce());
    expect(result.current.size).toBe(0);
  });

  it('does not ask for anything without ids', () => {
    renderHook(() => useAccountNames([]), { wrapper });
    expect(mocks.listNames).not.toHaveBeenCalled();
  });
});
