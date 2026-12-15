import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportsApi } from './reportsApi';
import { reportsApiMock } from './reportsApi.mock';
import { getReportsApi } from './reportsApiSelector';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getReportsApi', () => {
  it('selects the real API only when VITE_API_MODE is real', () => {
    vi.stubEnv('VITE_API_MODE', 'real');
    expect(getReportsApi()).toBe(reportsApi);
  });

  it('selects the mock API for any mode other than real', () => {
    vi.stubEnv('VITE_API_MODE', '');
    expect(getReportsApi()).toBe(reportsApiMock);

    vi.stubEnv('VITE_API_MODE', 'mock');
    expect(getReportsApi()).toBe(reportsApiMock);
  });
});
