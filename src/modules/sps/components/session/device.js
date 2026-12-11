// Simulated device fingerprint: a random id kept in this browser, used to key
// sign-in throttling per account + device (FRD 5.2.3.2 BL18).
const KEY = 'sps-nems-device-id';

export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = `dev-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return 'dev-unknown';
  }
}

// One-shot message shown on the sign-in page after an automatic sign-out.
const NOTICE = 'sps-nems-login-notice';

export function setLoginNotice(message) {
  try { sessionStorage.setItem(NOTICE, message); } catch { /* ignore */ }
}

export function takeLoginNotice() {
  try {
    const m = sessionStorage.getItem(NOTICE);
    sessionStorage.removeItem(NOTICE);
    return m;
  } catch {
    return null;
  }
}
