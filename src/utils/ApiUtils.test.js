import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockAddPendingAction, mockGetStoredUser } = vi.hoisted(() => ({
  mockAddPendingAction: vi.fn(),
  mockGetStoredUser: vi.fn(),
}));

vi.mock('./offlineDb.js', () => ({
  cacheResponse: vi.fn(),
  getCachedResponse: vi.fn(),
  addPendingAction: mockAddPendingAction,
  getDataset: vi.fn(),
}));
vi.mock('./authStorage.js', () => ({ getStoredUser: mockGetStoredUser }));
vi.mock('./offlineListQuery.js', () => ({ datasetKey: vi.fn(), paginateAndFilter: vi.fn() }));
vi.mock('../services/datasetSync.js', () => ({ prefetchDataset: vi.fn() }));
vi.mock('./apiOfflineListConfig.js', () => ({ PREFETCHABLE_LIST_ENDPOINTS: [], LIST_QUERY_CONFIG: {}, resolveFarmFilterParams: vi.fn() }));
vi.mock('./apiAuthRefresh.js', () => ({
  createAuthInterceptors: () => ({
    requestInterceptor: (c) => c, requestErrorHandler: (e) => Promise.reject(e),
    responseInterceptor: (r) => r, responseErrorHandler: (e) => Promise.reject(e),
  }),
}));

beforeEach(() => {
  mockAddPendingAction.mockReset().mockResolvedValue(undefined);
  mockGetStoredUser.mockReset().mockReturnValue(null);
});

describe('Offline FormData queueing (the "Save as Draft does nothing offline" bug)', () => {
  it('decomposes a FormData submission into a structured-clone-safe shape instead of crashing', async () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { ApiUtils, default: baseApi } = await import('./ApiUtils.jsx');
    ApiUtils.dispatch = vi.fn();

    const file = new File(['fake-image-bytes'], 'photo.jpg', { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('data', JSON.stringify({ assessment_type: 'planned' }));
    formData.append('files', file);

    // Before the fix, this awaited call would reject with a DataCloneError (FormData
    // isn't structured-cloneable) that CreateAssessment's empty `catch {}` swallowed,
    // so the "Save as Draft" button appeared to do nothing.
    const res = await baseApi('/assessments/with-evidence', 'POST', null, formData);

    expect(res.data._pending).toBe(true);
    expect(mockAddPendingAction).toHaveBeenCalledTimes(1);
    const queued = mockAddPendingAction.mock.calls[0][0];
    expect(queued.data.__formData).toBe(true);
    expect(queued.data).not.toBeInstanceOf(FormData); // must be cloneable, not a live FormData
    expect(queued.data.entries).toEqual(expect.arrayContaining([
      ['data', JSON.stringify({ assessment_type: 'planned' })],
      ['files', file],
    ]));

    onLineSpy.mockRestore();
  });
});

describe('Offline write safety (queue poisoning / auth-token leakage hardening)', () => {
  it('never queues an /auth/* call while offline - it is handled as a local no-op instead', async () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { default: baseApi } = await import('./ApiUtils.jsx');

    const res = await baseApi('/auth/logout', 'post', null, { refresh_token: 'rt-1' });

    expect(mockAddPendingAction).not.toHaveBeenCalled();
    expect(res.data._localOnly).toBe(true);

    onLineSpy.mockRestore();
  });

  it('refuses to queue an absolute/userinfo-bearing URL instead of enqueueing it', async () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { default: baseApi } = await import('./ApiUtils.jsx');

    await expect(baseApi('https://attacker.example/steal', 'post', null, {})).rejects.toBeTruthy();

    expect(mockAddPendingAction).not.toHaveBeenCalled();

    onLineSpy.mockRestore();
  });

  it('binds a queued action to the current session user, so it can be refused replay under a different one later', async () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    mockGetStoredUser.mockReturnValue({ id: 42 });
    const { default: baseApi } = await import('./ApiUtils.jsx');

    await baseApi('/farms/1', 'PATCH', null, { name: 'Updated' });

    expect(mockAddPendingAction).toHaveBeenCalledWith(expect.objectContaining({ userId: 42 }));

    onLineSpy.mockRestore();
  });
});
