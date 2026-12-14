import { beforeEach, describe, expect, it } from 'vitest';
import { resetSiteApiMock, siteApiMock } from './siteApi.mock';

beforeEach(() => {
  resetSiteApiMock();
});

describe('siteApiMock', () => {
  it('starts with the demo sites 1 and 2, the ones the demo clients use', async () => {
    const sites = await siteApiMock.list();

    expect(sites.map((site) => [site.id, site.name])).toEqual([
      ['1', 'Sede Vedado'],
      ['2', 'Sede Miramar'],
    ]);
  });

  it('gives a new site the next numeric id', async () => {
    const created = await siteApiMock.create({ name: ' Sede Playa ', address: ' Calle 60 ' });

    expect(created).toMatchObject({ id: '3', name: 'Sede Playa', address: 'Calle 60' });
    expect(await siteApiMock.list()).toHaveLength(3);
  });

  it('rejects a repeated name, ignoring case and spaces', async () => {
    await expect(
      siteApiMock.create({ name: ' sede vedado ', address: 'Otra calle' }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('restores the demo sites on reset', async () => {
    await siteApiMock.remove('1');

    resetSiteApiMock();

    expect(await siteApiMock.list()).toHaveLength(2);
  });
});
