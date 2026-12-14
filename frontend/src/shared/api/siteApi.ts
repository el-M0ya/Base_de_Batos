import { httpClient } from './httpClient';
import type { Site, SiteApi, SiteInput } from '../types/site';

/** Endpoint used by the gym-site administration API. */
const SITES_ENDPOINT = '/sites';

/** `SiteOutputDTO` as the backend sends it (`backend/app/adapters/routers/sites.py`). */
interface RawSite {
  id_site: number;
  name: string;
  address: string;
  /** Date and time of registration, e.g. `2026-01-10T09:30:00`. */
  created_at: string;
}

/**
 * Maps a backend site to the frontend shape.
 *
 * @remarks
 * Only the day of `created_at` is kept: it is shown as the registration date,
 * and a date without time is read the same in every time zone.
 */
function toSite(raw: RawSite): Site {
  return {
    id: String(raw.id_site),
    name: raw.name,
    address: raw.address,
    registrationDate: raw.created_at.slice(0, 10),
  };
}

/**
 * Real HTTP implementation of the site API.
 *
 * @remarks
 * Keeping endpoint details in this adapter means views and hooks depend only
 * on the stable {@link SiteApi} contract.
 */
export const siteApi: SiteApi = {
  /** Retrieves the sites from the backend. */
  async list(): Promise<Site[]> {
    const raw = await httpClient.get<RawSite[]>(SITES_ENDPOINT);
    return raw.map(toSite);
  },

  /** Creates a site in the backend. */
  async create(input: SiteInput): Promise<Site> {
    return toSite(await httpClient.post<RawSite>(SITES_ENDPOINT, input));
  },

  /** Updates a site in the backend. */
  async update(id: string, input: SiteInput): Promise<Site> {
    return toSite(await httpClient.put<RawSite>(`${SITES_ENDPOINT}/${id}`, input));
  },

  /** Removes a site from the backend (the backend answers 204). */
  async remove(id: string): Promise<undefined> {
    await httpClient.delete<undefined>(`${SITES_ENDPOINT}/${id}`);
    return undefined;
  },
};
