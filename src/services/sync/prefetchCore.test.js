import { describe, it, expect, vi, beforeEach } from 'vitest';

const { client, mockRefresh } = vi.hoisted(() => {
  const client = {
    request: vi.fn(),
    get: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn((ok, fail) => { client.onResponseError = fail; }) },
    },
  };
  return { client, mockRefresh: vi.fn() };
});

vi.mock('axios', () => ({ default: { create: () => client } }));
vi.mock('../../utils/ApiUtils', () => ({ ApiUtils: { refreshSession: mockRefresh } }));

import './prefetchCore.js';

const make401 = (config = { url: '/farms/1', headers: { Authorization: 'Bearer expired' } }) => ({
  isAxiosError: true,
  response: { status: 401 },
  config,
});

beforeEach(() => {
  client.request.mockReset();
  mockRefresh.mockReset();
});

describe('prefetchAxios (Sync Offline download)', () => {
  it('refreshes an expired access token once and retries the request with the new one', async () => {
    mockRefresh.mockResolvedValue('fresh-token');
    client.request.mockResolvedValue({ data: 'ok' });

    await expect(client.onResponseError(make401())).resolves.toEqual({ data: 'ok' });

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(client.request).toHaveBeenCalledWith(expect.objectContaining({
      url: '/farms/1',
      headers: expect.objectContaining({ Authorization: 'Bearer fresh-token' }),
    }));
  });

  it('does not loop when the retried request is refused again', async () => {
    const error = make401({ url: '/farms/1', headers: {}, _isRetry: true });

    await expect(client.onResponseError(error)).rejects.toBe(error);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('passes other errors straight through', async () => {
    const error = { isAxiosError: true, response: { status: 500 }, config: { url: '/farms/1' } };

    await expect(client.onResponseError(error)).rejects.toBe(error);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('fails the request when the refresh itself fails', async () => {
    mockRefresh.mockRejectedValue(new Error('refresh refused'));
    const error = make401();

    await expect(client.onResponseError(error)).rejects.toBe(error);
    expect(client.request).not.toHaveBeenCalled();
  });
});
