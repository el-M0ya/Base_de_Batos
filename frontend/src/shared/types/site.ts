/**
 * Gym site record exposed to the frontend.
 *
 * @remarks
 * The API adapter maps the backend's `id_site` and `created_at` fields to
 * this camelCase model. Shared because Sedes manages sites and Usuarios
 * offers them in the client's account form.
 */
export interface Site {
  /** Backend `id_site` as text (e.g. `"1"`); `Number(id)` gives the id to send. */
  id: string;
  /** Required unique site name. */
  name: string;
  /** Required physical address of the gym site. */
  address: string;
  /** Day the site was registered (`YYYY-MM-DD`). */
  registrationDate?: string;
  /** Last update timestamp when supplied by the backend. */
  updatedAt?: string;
}

/**
 * Fields accepted by site create and update operations.
 */
export interface SiteInput {
  /** Required unique site name. */
  name: string;
  /** Required physical address. */
  address: string;
}

/** Contract shared by the real and in-memory site API implementations. */
export interface SiteApi {
  /** Retrieves all gym sites. */
  list(): Promise<Site[]>;
  /** Creates a gym site. */
  create(input: SiteInput): Promise<Site>;
  /** Updates a gym site. */
  update(id: string, input: SiteInput): Promise<Site>;
  /** Deletes a gym site. */
  remove(id: string): Promise<undefined>;
}
