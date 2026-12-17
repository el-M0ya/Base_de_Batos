/**
 * Tests for the shared HTTP client (E4-05).
 *
 * @remarks
 * `fetch` is replaced by a fake function: the real backend is never called.
 * Covers sending the token, reading FastAPI errors and reporting 401s.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiError';
import { HttpClient } from './httpClient';

/** Builds a fake HTTP response with a JSON body and the given status code. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Replaces `fetch` with a fake function that always returns `response`. */
function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Returns the headers sent in the first `fetch` call. */
function sentHeaders(fetchMock: ReturnType<typeof vi.fn>): Headers {
  const requestInit = fetchMock.mock.calls[0]?.[1] as RequestInit;
  return new Headers(requestInit.headers);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HttpClient', () => {
  it('ignora el 401 de la sesión anterior', async () => {
    mockFetch(jsonResponse(401, {}));
    const client = new HttpClient();
    let token = 'old';
    const onUnauthorized = vi.fn();
    client.setAuthHandlers({ getToken: () => token, onUnauthorized });
    const pending = client.get('/exercises');
    token = 'new';
    await expect(pending).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
  it('resuelve una base relativa al servidor actual', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '/api');
    try {
      const fetchMock = mockFetch(jsonResponse(200, {}));
      await new HttpClient().get('/exercises');
      expect(String(fetchMock.mock.calls[0]?.[0])).toBe(window.location.origin + '/api/exercises');
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it('envía el token como cabecera Authorization cuando hay sesión', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { ok: true }));
    const client = new HttpClient();
    client.setAuthHandlers({ getToken: () => 'abc123', onUnauthorized: vi.fn() });

    await client.get('/exercises');

    expect(sentHeaders(fetchMock).get('Authorization')).toBe('Bearer abc123');
  });

  it('no envía Authorization si nadie registró la sesión', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { ok: true }));
    const client = new HttpClient();

    await client.get('/exercises');

    expect(sentHeaders(fetchMock).has('Authorization')).toBe(false);
  });

  it('sends a PATCH with the JSON body', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { id_user: 4 }));
    const client = new HttpClient();

    await expect(client.patch('/users/4', { name: 'Ana' })).resolves.toEqual({ id_user: 4 });

    const requestInit = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(requestInit.method).toBe('PATCH');
    expect(requestInit.body).toBe(JSON.stringify({ name: 'Ana' }));
    expect(sentHeaders(fetchMock).get('Content-Type')).toBe('application/json');
  });

  it('usa el campo detail de FastAPI como mensaje de error', async () => {
    mockFetch(jsonResponse(401, { detail: 'The account is inactive.' }));
    const client = new HttpClient();

    const error = await client.post('/auth/login', {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).message).toBe('The account is inactive.');
  });

  it('lee el mensaje y el código cuando FastAPI anida el cuerpo de error en detail', async () => {
    mockFetch(
      jsonResponse(401, {
        detail: { message: 'The account is inactive.', code: 'AUTHENTICATION_FAILED' },
      }),
    );
    const client = new HttpClient();

    const error = await client.post('/auth/login', {}).catch((e: unknown) => e);

    expect((error as ApiError).message).toBe('The account is inactive.');
    expect((error as ApiError).code).toBe('AUTHENTICATION_FAILED');
  });

  it('avisa con onUnauthorized cuando el backend rechaza el token', async () => {
    mockFetch(jsonResponse(401, { detail: 'The access token is invalid.' }));
    const onUnauthorized = vi.fn();
    const client = new HttpClient();
    client.setAuthHandlers({ getToken: () => 'token-caducado', onUnauthorized });

    await expect(client.get('/exercises')).rejects.toBeInstanceOf(ApiError);

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('no avisa con onUnauthorized si el 401 llega sin token (login fallido)', async () => {
    mockFetch(jsonResponse(401, { detail: 'Invalid email or password.' }));
    const onUnauthorized = vi.fn();
    const client = new HttpClient();
    client.setAuthHandlers({ getToken: () => null, onUnauthorized });

    await expect(client.post('/auth/login', {})).rejects.toBeInstanceOf(ApiError);

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
