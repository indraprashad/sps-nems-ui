import { audit, alertManagers } from '../lib/audit';
import { CommitError } from '../lib/utils';

/**
 * Brute-force protection for password sign-in (FRD 5.2.3.2 BL11, BL18):
 * - per account + device: progressive delay (1s, 2s, 4s… capped) and an
 *   arithmetic challenge after CHALLENGE_AFTER failures;
 * - per account: lockout after settings.lockoutAttempts failures for
 *   settings.lockoutMinutes (NDI sign-in still works while locked);
 * - Managers are alerted when an account is locked repeatedly.
 */
export const CHALLENGE_AFTER = 3;
const MAX_DELAY_S = 30;

export const lockoutPolicy = (db) => ({
  attempts: db.settings?.lockoutAttempts ?? 5,
  minutes: db.settings?.lockoutMinutes ?? 15,
});

export const throttleKey = (empId, deviceId) => `${empId}::${deviceId || 'unknown-device'}`;

const accountGuard = (db, empId) => {
  db.loginGuards ||= {};
  db.loginGuards[empId] ||= { failures: 0, lockedUntil: null, lockCount: 0 };
  return db.loginGuards[empId];
};

const deviceGuard = (db, key) => {
  db.loginThrottle ||= {};
  db.loginThrottle[key] ||= { failures: 0, nextAllowedAt: null, challenge: null };
  return db.loginThrottle[key];
};

const newChallenge = () => {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 2 + Math.floor(Math.random() * 8);
  return { a, b };
};

/** Throws when this attempt must not be evaluated yet. Call before checking the password. */
export function checkThrottle(db, empId, deviceId, challengeAnswer) {
  const acc = accountGuard(db, empId);
  if (acc.lockedUntil && new Date(acc.lockedUntil) > new Date()) {
    const mins = Math.ceil((new Date(acc.lockedUntil) - new Date()) / 60000);
    audit(db, null, 'LOGIN_BLOCKED_LOCKED', 'session', `Employee ID ${empId}`);
    throw new CommitError(`Too many failed attempts. Password sign-in is locked for ${mins} more minute(s). Bhutan NDI sign-in is still available.`);
  }
  const dev = deviceGuard(db, throttleKey(empId, deviceId));
  if (dev.nextAllowedAt && new Date(dev.nextAllowedAt) > new Date()) {
    const secs = Math.ceil((new Date(dev.nextAllowedAt) - new Date()) / 1000);
    throw new CommitError(`Please wait ${secs}s before trying again.`);
  }
  if (dev.challenge) {
    const expected = dev.challenge.a + dev.challenge.b;
    if (String(challengeAnswer ?? '').trim() !== String(expected)) {
      dev.challenge = newChallenge();
      audit(db, null, 'LOGIN_CHALLENGE_FAILED', 'session', `Employee ID ${empId}`);
      throw new CommitError('The security check answer was wrong. Please solve the new question.');
    }
  }
}

/** Records a failed password attempt and throws the message to show. */
export function recordFailure(db, empId, deviceId, genericMessage) {
  const { attempts, minutes } = lockoutPolicy(db);
  const acc = accountGuard(db, empId);
  const dev = deviceGuard(db, throttleKey(empId, deviceId));
  acc.failures += 1;
  dev.failures += 1;
  audit(db, null, 'LOGIN_FAILED', 'session', `Employee ID ${empId} (attempt ${acc.failures}, device ${deviceId})`);

  if (acc.failures >= attempts) {
    acc.lockedUntil = new Date(Date.now() + minutes * 60000).toISOString();
    acc.failures = 0;
    acc.lockCount += 1;
    dev.failures = 0;
    dev.challenge = null;
    dev.nextAllowedAt = null;
    audit(db, null, 'ACCOUNT_LOCKED', 'session', `Employee ID ${empId} locked for ${minutes} min`);
    if (acc.lockCount >= 2) alertManagers(db, 'Account locked repeatedly', `Employee ID ${empId} has been locked ${acc.lockCount} times.`);
    throw new CommitError(`Account locked for ${minutes} minutes after ${attempts} failed attempts. You can still sign in with Bhutan NDI.`);
  }

  const delay = Math.min(MAX_DELAY_S, 2 ** (dev.failures - 1));
  dev.nextAllowedAt = new Date(Date.now() + delay * 1000).toISOString();
  if (dev.failures >= CHALLENGE_AFTER) dev.challenge = newChallenge();
  throw new CommitError(genericMessage);
}

export function clearFailures(db, empId, deviceId) {
  accountGuard(db, empId).failures = 0;
  if (db.loginThrottle) delete db.loginThrottle[throttleKey(empId, deviceId)];
}

/** UI helper: current throttle state for this account + device (read-only). */
export function throttleState(db, empId, deviceId) {
  const dev = db.loginThrottle?.[throttleKey(empId, deviceId)];
  const acc = db.loginGuards?.[empId];
  return {
    challenge: dev?.challenge || null,
    nextAllowedAt: dev?.nextAllowedAt || null,
    lockedUntil: acc?.lockedUntil && new Date(acc.lockedUntil) > new Date() ? acc.lockedUntil : null,
  };
}
