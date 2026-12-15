import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getRoutineAssignmentApi: vi.fn(),
  listClientAssignments: vi.fn(),
}));

vi.mock('./routineAssignmentApiSelector', () => ({
  getRoutineAssignmentApi: mocks.getRoutineAssignmentApi,
}));

import { useClientAssignments } from './useRoutineAssignment';

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getRoutineAssignmentApi.mockReturnValue({
    getOptions: vi.fn(),
    listRoutines: vi.fn(),
    listClientPrograms: vi.fn(),
    listClientAssignments: mocks.listClientAssignments,
    createAssignment: vi.fn(),
  });
  mocks.listClientAssignments.mockResolvedValue([]);
});

describe('useClientAssignments', () => {
  it('does not request assignments for an empty client id', () => {
    const query = renderHook(() => useClientAssignments('administrator', ''), {
      wrapper: createWrapper(new QueryClient()),
    });

    expect(query.result.current.fetchStatus).toBe('idle');
    expect(mocks.listClientAssignments).not.toHaveBeenCalled();
  });
});
