import { audit, alertManagers, sendEmail } from '../lib/audit';
import { nowIso, deviceName, CommitError } from '../lib/utils';
import { checkThrottle, recordFailure, clearFailures } from './loginThrottle';

const GENERIC = 'Invalid Employee ID or password.';

/** Settings this module reads (Fork C / System Settings owns the values). */
export const sessionPolicy = (db) => ({
  idleMinutes: Number(db.settings?.idleTimeoutMin ?? 15),
  absoluteHours: Number(db.settings?.absoluteTimeoutHours ?? 8),
  ndiAvailable: db.settings?.ndiAvailable ?? true,
});

/** Demo security keys (FIDO2/WebAuthn style) registered to Manager accounts. */
export const securityKeysOf = (user) => user?.securityKeys
  ?? (user?.roles.includes('MANAGER') ? [{ id: `key-${user.empId}`, label: 'YubiKey 5 NFC (BFDA-issued)' }] : []);

function startSession(db, user, method, deviceId) {
  const device = deviceName();
  const prev = { at: user.lastLoginAt, device: user.lastLoginDevice };
  if (user.roles.includes('MANAGER') && !user.knownDevices.includes(device)) {
    alertManagers(db, 'Manager sign-in from a new device', `${user.name} signed in from ${device}.`, user.id);
    user.knownDevices.push(device);
  }
  const now = nowIso();
  user.lastLoginAt = now;
  user.lastLoginDevice = device;
  db.session = {
    userId: user.id, startedAt: now, method, previous: prev, deviceId: deviceId || null,
    expiresAt: new Date(Date.now() + sessionPolicy(db).absoluteHours * 3600000).toISOString(),
  };
  audit(db, user, 'LOGIN_SUCCESS', 'session', `${method} sign-in from ${device}`);
}

/**
 * Employee ID + password (FRD 5.2.3.2 BR-2 BL4–BL11, BL13, BL18).
 * `opts.deviceId` keys the throttle; `opts.challengeAnswer` answers the check
 * shown after repeated failures.
 */
export function passwordLogin(db, _actor, empId, password, opts = {}) {
  const { deviceId, challengeAnswer } = opts;
  checkThrottle(db, empId, deviceId, challengeAnswer);
  const user = db.users.find((u) => u.empId === empId);
  if (!user || user.password !== password) recordFailure(db, empId, deviceId, GENERIC);
  if (user.roles.includes('MANAGER')) {
    audit(db, null, 'LOGIN_FAILED', 'session', `${empId}: password login disabled for Manager accounts`);
    throw new CommitError('Password sign-in is disabled for Manager accounts. Please use Login with Bhutan NDI.');
  }
  if (user.status !== 'ACTIVE') {
    audit(db, null, 'LOGIN_DENIED_STATUS', 'session', `${empId} status ${user.status}`);
    throw new CommitError(GENERIC);
  }
  clearFailures(db, empId, deviceId);
  startSession(db, user, 'Password', deviceId);
}

/** Simulated Bhutan NDI wallet proof (FRD 5.2.3.2 BR-2 BL2–BL3). */
export function ndiLogin(db, _actor, empId, opts = {}) {
  if (!sessionPolicy(db).ndiAvailable) {
    audit(db, null, 'LOGIN_FAILED', 'session', `NDI unavailable (attempt for ${empId})`);
    throw new CommitError('Bhutan NDI is currently unavailable. Managers can use their security key; other users can sign in with Employee ID and password.');
  }
  const user = db.users.find((u) => u.empId === empId && u.ndiBound);
  if (!user || user.status !== 'ACTIVE') {
    audit(db, null, 'LOGIN_FAILED', 'session', `NDI proof for ${empId} did not match an active account`);
    throw new CommitError('Your NDI identity is not linked to an active SPS-NEMS account.');
  }
  startSession(db, user, 'Bhutan NDI', opts.deviceId);
}

/**
 * Phishing-resistant fallback for Managers while NDI is down (FRD 5.2.3.2
 * BL13). Simulates a FIDO2 security-key assertion.
 */
export function securityKeyLogin(db, _actor, empId, keyId, opts = {}) {
  if (sessionPolicy(db).ndiAvailable) throw new CommitError('Security-key sign-in is only offered while Bhutan NDI is unavailable.');
  const user = db.users.find((u) => u.empId === empId);
  const key = securityKeysOf(user).find((k) => k.id === keyId);
  if (!user || !user.roles.includes('MANAGER') || user.status !== 'ACTIVE' || !key) {
    audit(db, null, 'LOGIN_FAILED', 'session', `Security-key assertion for ${empId} rejected`);
    throw new CommitError('This security key is not registered to an active Manager account.');
  }
  startSession(db, user, `Security key (${key.label}) — NDI fallback`, opts.deviceId);
}

/** `event` is 'LOGOUT' or 'SESSION_TIMEOUT' / 'SESSION_ENDED' for automatic sign-outs. */
export function logout(db, actor, reason = 'User logout', event = 'LOGOUT') {
  if (actor) audit(db, actor, event, 'session', reason);
  db.session = null;
}

/**
 * Why the current session must end, or null if it is still valid
 * (FRD 5.2.3.2 BL19: re-check status and roles on every request).
 */
export function sessionProblem(db, me) {
  if (!db.session) return 'Please sign in to continue.';
  if (!me) return 'Your account no longer exists. Please contact the NEP Manager.';
  if (me.status !== 'ACTIVE') return `Your account is ${String(me.status).toLowerCase()}, so you have been signed out.`;
  if (!me.roles?.length) return 'Your account has no roles assigned, so you have been signed out.';
  if (db.session.expiresAt && new Date(db.session.expiresAt) <= new Date()) {
    return 'Your session reached its maximum length. Please sign in again.';
  }
  return null;
}

/** Step-up re-authentication for sensitive actions (FRD 5.2.3.2 BL14). */
export function stepUp(db, actor, method, value) {
  let ok;
  if (method === 'NDI') ok = value === actor.empId;
  else if (method === 'KEY') ok = securityKeysOf(actor).some((k) => k.id === value);
  else ok = !!actor.password && value === actor.password;
  audit(db, actor, ok ? 'STEP_UP_SUCCESS' : 'STEP_UP_FAILED', 'session', method);
  if (!ok) throw new CommitError('Re-authentication failed.');
  return true;
}

export function notifyUser(db, user, subject, body) {
  sendEmail(db, user.email, subject, body);
}
