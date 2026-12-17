import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountNamesApi } from './accountNamesApi';
import { accountNamesApiMock } from './accountNamesApi.mock';
import { httpClient } from './httpClient';

afterEach(() => vi.restoreAllMocks());

describe('accountNamesApi', () => {
  it('splits a long directory lookup into bounded requests', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([]);
    await accountNamesApi.listNames(Array.from({ length: 101 }, (_, i) => i + 1));
    expect(get).toHaveBeenCalledTimes(3);
    expect(get).toHaveBeenLastCalledWith('/users/names', { params: { ids: '101' } });
  });
  it('asks for every id in one request and keeps only id and name', async () => {
    const get = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValue([{ id_user: 10, name: 'Laura Pérez', role: 'TRAINER' }]);

    await expect(accountNamesApi.listNames([10, 20])).resolves.toEqual([
      { id: 10, name: 'Laura Pérez' },
    ]);
    expect(get).toHaveBeenCalledWith('/users/names', { params: { ids: '10,20' } });
  });
});

describe('accountNamesApiMock', () => {
  it('leaves unknown ids out, like the backend', async () => {
    await expect(accountNamesApiMock.listNames([10, 999])).resolves.toEqual([
      { id: 10, name: 'Laura Pérez' },
    ]);
  });
});
