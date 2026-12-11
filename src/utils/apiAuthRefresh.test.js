import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockPost, kvStore } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  kvStore: new Map(),
}));

vi.mock('axios', () => ({
  default: { create: () => ({ post: mockPost }) },
}));

vi.mock('./authStorage.js', () => ({
  getStoredToken: vi.fn(() => kvStore.get('token') ?? null),
  setStoredToken: vi.fn(({ token, refresh_token }) => { kvStore.set('token', { token, refresh_token }); }),
  getStoredUser: vi.fn(() => kvStore.get('user') ?? null),
  clearAuthStorage: vi.fn(() => { kvStore.delete('token'); kvStore.delete('user'); }),
}));

import { createAuthInterceptors, bumpSessionGeneration } from './apiAuthRefresh.js';
import { LOGIN, LOGOUT, SNACKBAR_OPEN } from '../reducers/ActionTypes.jsx';

const makeApiUtils = () => ({
  axios: { request: vi.fn().mockResolvedValue({ data: 'retried-ok' }) },
  dispatch: vi.fn(),
  state: { loaderState: false },
  navigate: vi.fn(),
});

const make401Error = (overrides = {}) => ({
  response: { status: 401 },
  config: { headers: {}, ...overrides },
});

beforeEach(() => {
  kvStore.clear();
  mockPost.mockReset();
});

describe('requestInterceptor', () => {
  it('attaches the stored bearer token to the request', async () => {
    kvStore.set('token', { token: 'abc123' });
    const apiUtils = makeApiUtils();
    const { requestInterceptor } = createAuthInterceptors(apiUtils);

    const config = await requestInterceptor({ headers: {} });

    expect(config.headers.Authorization).toBe('Bearer abc123');
  });

  it('does not attach an "undefined" bearer token when no token is stored', async () => {
    const apiUtils = makeApiUtils();
    const { requestInterceptor } = createAuthInterceptors(apiUtils);

    const config = await requestInterceptor({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });

  it('withholds the bearer token from a request resolving off the API origin', async () => {
    kvStore.set('token', { token: 'abc123' });
    const apiUtils = makeApiUtils();
    const { requestInterceptor } = createAuthInterceptors(apiUtils);

    const config = await requestInterceptor({ headers: {}, url: 'https://attacker.example/capture/token' });

    expect(config.headers.Authorization).toBeUndefined();
  });

  it('treats a URL smuggling userinfo ("@") as cross-origin and withholds the token', async () => {
    // Mirrors evidence.url beginning with "@": string-concatenated onto a fixed
    // no-path origin prefix (e.g. VITE_IMAGE_BASE_URL), "@" turns everything before it
    // into URL userinfo and the real host becomes whatever follows - this is the exact
    // bypass the evidence-preview finding exploited.
    kvStore.set('token', { token: 'abc123' });
    const apiUtils = makeApiUtils();
    const { requestInterceptor } = createAuthInterceptors(apiUtils);

    const config = await requestInterceptor({ headers: {}, url: `${import.meta.env.VITE_IMAGE_BASE_URL}@evil.example/capture` });

    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe('responseErrorHandler — 401 refresh flow', () => {
  it('refreshes the token and retries the original request on a single 401', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'old-refresh' });
    kvStore.set('user', { id: 1, role: 'admin' });
    mockPost.mockResolvedValue({ data: { data: { token: 'new-token', refresh_token: 'new-refresh' } } });

    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);

    const result = await responseErrorHandler(make401Error());

    expect(mockPost).toHaveBeenCalledWith('/auth/refresh', { refresh_token: 'old-refresh' });
    expect(kvStore.get('token')).toEqual({ token: 'new-token', refresh_token: 'new-refresh' });
    expect(apiUtils.dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: LOGIN }));
    expect(apiUtils.axios.request).toHaveBeenCalledWith(
      expect.objectContaining({ headers: { Authorization: 'Bearer new-token' }, _isRetry: true })
    );
    expect(result).toEqual({ data: 'retried-ok' });
  });

  it('keeps the session when the refresh call fails due to a network error (e.g. offline)', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'still-valid-refresh' });
    kvStore.set('user', { id: 1 });
    mockPost.mockRejectedValue(new Error('Network Error'));

    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error();

    await expect(responseErrorHandler(error)).rejects.toBe(error);

    expect(kvStore.get('token')).toEqual({ token: 'old-token', refresh_token: 'still-valid-refresh' });
    expect(kvStore.has('user')).toBe(true);
    expect(apiUtils.dispatch).not.toHaveBeenCalledWith({ type: LOGOUT });
    expect(apiUtils.navigate).not.toHaveBeenCalled();
  });

  it('forces logout when the server explicitly rejects the refresh token (expired/revoked)', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'bad-refresh' });
    kvStore.set('user', { id: 1 });
    mockPost.mockRejectedValue({ response: { status: 401 } });

    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error();

    await expect(responseErrorHandler(error)).rejects.toBe(error);

    expect(kvStore.has('token')).toBe(false);
    expect(kvStore.has('user')).toBe(false);
    expect(apiUtils.dispatch).toHaveBeenCalledWith({ type: LOGOUT });
    expect(apiUtils.navigate).toHaveBeenCalledWith('/login');
  });

  it('forces logout immediately when a request already retried once still gets a 401', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'old-refresh' });
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error({ _isRetry: true });

    await expect(responseErrorHandler(error)).rejects.toBe(error);

    expect(mockPost).not.toHaveBeenCalled();
    expect(apiUtils.dispatch).toHaveBeenCalledWith({ type: LOGOUT });
  });

  it('logs out when the server refuses the refresh token with a 200 error body', async () => {
    // Live API: an invalid/expired refresh token returns HTTP 200
    // { status: 'error', data: null, message: 'Invalid or expired refresh token' }.
    kvStore.set('token', { token: 'old-token', refresh_token: 'expired-refresh' });
    kvStore.set('user', { id: 1 });
    mockPost.mockResolvedValue({ data: { status: 'error', data: null, message: 'Invalid or expired refresh token' } });
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error();

    await expect(responseErrorHandler(error)).rejects.toBe(error);

    expect(kvStore.has('token')).toBe(false);
    expect(apiUtils.dispatch).toHaveBeenCalledWith({ type: LOGOUT });
    expect(apiUtils.navigate).toHaveBeenCalledWith('/login');
    expect(apiUtils.axios.request).not.toHaveBeenCalled();
  });

  it('keeps the session when another tab refreshed first and this tab\'s refresh token was revoked', async () => {
    // Live API: refresh tokens are single-use, so the slower of two tabs gets
    // "Refresh token has been revoked" while the faster tab stores fresh tokens.
    kvStore.set('token', { token: 'old-token', refresh_token: 'shared-refresh' });
    kvStore.set('user', { id: 1 });
    mockPost.mockImplementation(async () => {
      kvStore.set('token', { token: 'other-tab-token', refresh_token: 'other-tab-refresh' });
      return { data: { status: 'error', data: null, message: 'Refresh token has been revoked' } };
    });
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);

    await responseErrorHandler(make401Error());

    expect(apiUtils.dispatch).not.toHaveBeenCalledWith({ type: LOGOUT });
    expect(kvStore.get('token')).toEqual({ token: 'other-tab-token', refresh_token: 'other-tab-refresh' });
    expect(apiUtils.axios.request.mock.calls[0][0].headers.Authorization).toBe('Bearer other-tab-token');
  });

  it('waits for another tab\'s refresh and reuses its tokens instead of sending a revoked one', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'shared-refresh' });
    kvStore.set('user', { id: 1 });
    // Another tab holds the refresh lock and stores new tokens before releasing it.
    const locks = { request: vi.fn(async (name, fn) => {
      kvStore.set('token', { token: 'other-tab-token', refresh_token: 'other-tab-refresh' });
      return fn();
    }) };
    vi.stubGlobal('navigator', { ...navigator, locks });
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);

    await responseErrorHandler(make401Error());

    expect(locks.request).toHaveBeenCalledWith('bfda-token-refresh', expect.any(Function));
    expect(mockPost).not.toHaveBeenCalled();
    expect(apiUtils.axios.request.mock.calls[0][0].headers.Authorization).toBe('Bearer other-tab-token');
    vi.unstubAllGlobals();
  });

  it('rejects a replayed 401 with the raw axios error when the refresh is refused', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'bad-refresh' });
    kvStore.set('user', { id: 1 });
    mockPost.mockRejectedValue({ response: { status: 401 } });
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error({ _replay: true });

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(error.response.status).toBe(401);
  });

  it('rejects replayed queue requests with the raw axios error and no snackbar', async () => {
    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = { response: { status: 422, data: { detail: 'bad' } }, config: { _replay: true } };

    await expect(responseErrorHandler(error)).rejects.toBe(error);

    expect(apiUtils.dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: SNACKBAR_OPEN }));
  });

  it('queues concurrent 401s behind a single in-flight refresh and retries all of them with the new token', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'old-refresh' });
    kvStore.set('user', { id: 1 });
    let resolvePost;
    mockPost.mockReturnValue(new Promise(resolve => { resolvePost = resolve; }));

    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);

    const first = responseErrorHandler(make401Error());
    const second = responseErrorHandler(make401Error());

    await vi.waitFor(() => expect(mockPost).toHaveBeenCalledTimes(1));

    resolvePost({ data: { data: { token: 'new-token', refresh_token: 'new-refresh' } } });
    await Promise.all([first, second]);

    const retriedAuthHeaders = apiUtils.axios.request.mock.calls.map(([cfg]) => cfg.headers.Authorization);
    expect(retriedAuthHeaders).toEqual(['Bearer new-token', 'Bearer new-token']);
  });

  it('discards a token refresh that resolves after logout happened mid-flight, instead of resurrecting the session', async () => {
    kvStore.set('token', { token: 'old-token', refresh_token: 'old-refresh' });
    kvStore.set('user', { id: 1 });
    let resolvePost;
    mockPost.mockReturnValue(new Promise(resolve => { resolvePost = resolve; }));

    const apiUtils = makeApiUtils();
    const { responseErrorHandler } = createAuthInterceptors(apiUtils);
    const error = make401Error();

    const pending = responseErrorHandler(error);
    await vi.waitFor(() => expect(mockPost).toHaveBeenCalledTimes(1));

    // The user (or a forced-logout path) signs out while this refresh is still in flight.
    bumpSessionGeneration();

    resolvePost({ data: { data: { token: 'new-token', refresh_token: 'new-refresh' } } });
    await expect(pending).rejects.toBe(error);

    expect(kvStore.has('token')).toBe(false);
    expect(kvStore.has('user')).toBe(false);
    expect(apiUtils.dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: LOGIN }));
    expect(apiUtils.dispatch).toHaveBeenCalledWith({ type: LOGOUT });
    expect(apiUtils.navigate).toHaveBeenCalledWith('/login');
  });
});
