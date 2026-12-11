import { describe, it, expect, vi, afterEach } from 'vitest';
import { getStoredToken, setStoredToken, getStoredUser, setStoredUser, roleFromToken, clearAuthStorage } from './authStorage.js';

afterEach(() => {
  vi.restoreAllMocks();
  clearAuthStorage();
});

describe('authStorage', () => {
  it('keeps the session in memory for this tab when localStorage refuses the write', () => {
    localStorage.setItem('token', JSON.stringify({ token: 'old', refresh_token: 'old-r' }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });

    expect(setStoredToken({ token: 'new', refresh_token: 'new-r' })).toBe(false);
    expect(getStoredToken()).toEqual({ token: 'new', refresh_token: 'new-r' });
  });

  it('takes the user role from the access token, not the editable stored user record', () => {
    const payload = btoa(JSON.stringify({ sub: 'u1', role: 'read_only' })).replace(/=+$/, '');
    setStoredToken({ token: `h.${payload}.sig`, refresh_token: 'r' });
    setStoredUser({ id: 'u1', name: 'A', role: 'admin' });

    expect(getStoredUser()).toEqual({ id: 'u1', name: 'A', role: 'read_only' });
  });

  it('gives no role when the token has none or is unreadable', () => {
    setStoredUser({ id: 'u1', role: 'admin' });
    setStoredToken({ token: 'not-a-jwt', refresh_token: 'r' });
    expect(getStoredUser().role).toBeUndefined();
    expect(roleFromToken(undefined)).toBeNull();
  });

  it('reports a successful write', () => {
    expect(setStoredToken({ token: 't', refresh_token: 'r' })).toBe(true);
    expect(JSON.parse(localStorage.getItem('token'))).toEqual({ token: 't', refresh_token: 'r' });
  });
});
