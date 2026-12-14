import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from './httpClient';
import { siteApi } from './siteApi';

/** `SiteOutputDTO` as the backend sends it. */
const rawSite = {
  id_site: 7,
  name: 'Sede Vedado',
  address: 'Calle 23, Vedado',
  created_at: '2026-01-10T23:30:00',
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('siteApi', () => {
  it('maps id_site to a text id and created_at to the registration day', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue([rawSite]);

    await expect(siteApi.list()).resolves.toEqual([
      { id: '7', name: 'Sede Vedado', address: 'Calle 23, Vedado', registrationDate: '2026-01-10' },
    ]);
    expect(get).toHaveBeenCalledWith('/sites');
  });

  it('creates with POST and maps the answer', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue(rawSite);
    const input = { name: 'Sede Vedado', address: 'Calle 23, Vedado' };

    await expect(siteApi.create(input)).resolves.toMatchObject({ id: '7' });
    expect(post).toHaveBeenCalledWith('/sites', input);
  });

  it('updates with PUT on the numeric id', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue({ ...rawSite, name: 'Sede Centro' });
    const input = { name: 'Sede Centro', address: 'Calle 23, Vedado' };

    await expect(siteApi.update('7', input)).resolves.toMatchObject({ name: 'Sede Centro' });
    expect(put).toHaveBeenCalledWith('/sites/7', input);
  });

  it('deletes with DELETE on the numeric id', async () => {
    const remove = vi.spyOn(httpClient, 'delete').mockResolvedValue(undefined);

    await expect(siteApi.remove('7')).resolves.toBeUndefined();
    expect(remove).toHaveBeenCalledWith('/sites/7');
  });
});
