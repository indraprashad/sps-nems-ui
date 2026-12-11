import { audit, sendTemplate, alertManagersTpl } from '../lib/audit';
import { nowIso, uid, randomToken, EMAIL_RE, PHONE_RE, passwordIssues, ValidationError, CommitError } from '../lib/utils';
import { incompatiblePair, ROLE_LABEL } from '../lib/permissions';
import { findZest } from '../data/zest';

const requireManager = (actor) => {
  if (!actor?.roles.includes('MANAGER')) throw new Error('Only the NEP Manager can manage users.');
};

const HOUR = 3600000;
const since = (list, ms) => list.filter((x) => Date.now() - new Date(x.at || x.createdAt).getTime() < ms);

/** Only the five fields in FRD 6.1 leave the ZESt boundary (BL20 data minimisation). */
export const minimiseZest = (z) => ({ empId: z.empId, name: z.name, agency: z.agency, division: z.division, designation: z.designation });

/** Alerts Managers once a day when lookups far exceed registrations (FRD BL20). */
function checkLookupVolume(db) {
  const lookups = since(db.zestLookups, 24 * HOUR).length;
  const registrations = since(db.users.filter((u) => u.createdAt), 24 * HOUR).length;
  const ratio = db.settings.zestLookupAlertRatio ?? 5;
  const last = db.jobs?.zestVolumeAlertAt;
  if (lookups >= 5 && lookups >= ratio * Math.max(1, registrations) && (!last || Date.now() - new Date(last).getTime() > 24 * HOUR)) {
    db.jobs = { ...db.jobs, zestVolumeAlertAt: nowIso() };
    alertManagersTpl(db, 'ZEST_VOLUME_ALERT', { lookups, registrations });
    audit(db, null, 'ZEST_VOLUME_ALERT', 'zest', `${lookups} lookups vs ${registrations} registrations in 24 h`);
  }
}

/** ZESt lookup — rate limited, logged, minimised; fails when ZESt is "down" (FRD 5.2.2.2 BR-4 BL1, BL2, BL20). */
export function zestLookup(db, actor, empId) {
  requireManager(actor);
  const limit = db.settings.zestLookupsPerHour ?? 20;
  if (since(db.zestLookups.filter((l) => l.by === actor.id), HOUR).length >= limit) {
    audit(db, actor, 'ZEST_LOOKUP_RATE_LIMITED', 'zest', `Employee ID ${empId}; limit ${limit}/hour`);
    throw new CommitError(`You have reached the limit of ${limit} ZESt lookups per hour. Try again later.`);
  }
  db.zestLookups.push({ at: nowIso(), by: actor.id, empId });
  audit(db, actor, 'ZEST_LOOKUP', 'zest', `Employee ID ${empId}`);
  checkLookupVolume(db);
  if (!db.settings.zestAvailable) return { unavailable: true };
  const z = findZest(empId);
  if (!z) throw new CommitError('Employee ID not found in ZESt. Check the number and try again.');
  if (z.zestStatus === 'separated') throw new CommitError('ZESt shows this employee as separated.');
  return { employee: minimiseZest(z) };
}

function validateRegistration(db, form, excludeId) {
  const f = {};
  if (!EMAIL_RE.test(form.email || '')) f.email = 'Enter a valid email address';
  if (!PHONE_RE.test(form.contact || '')) f.contact = 'Contact number must be 8 digits';
  if (!form.roles?.length) f.roles = 'Assign at least one role';
  const pair = incompatiblePair(form.roles || []);
  if (pair) f.roles = `${ROLE_LABEL[pair[0]]} cannot be combined with ${ROLE_LABEL[pair[1]]}`;
  const others = db.users.filter((u) => u.id !== excludeId);
  if (others.some((u) => u.email.toLowerCase() === (form.email || '').toLowerCase())) f.email = 'Email already registered';
  if (!excludeId && others.some((u) => u.empId === form.empId)) f.empId = 'Employee ID already registered';
  if (Object.keys(f).length) throw new ValidationError(f);
}

function issueActivation(db, user) {
  db.activationTokens.forEach((t) => { if (t.userId === user.id && !t.used) t.revoked = true; });
  const token = randomToken(20);
  const hours = db.settings.activationLinkHours;
  db.activationTokens.push({ token, userId: user.id, expiresAt: new Date(Date.now() + hours * 3600000).toISOString(), used: false, revoked: false });
  sendTemplate(db, 'ACCOUNT_ACTIVATION', user.email, { name: user.name, hours }, `/activate/${token}`);
}

/** Always created as Pending Activation (FRD BL7, BL14). Queued if ZESt is unavailable (BL21). */
export function registerUser(db, actor, form) {
  requireManager(actor);
  validateRegistration(db, form);
  if (!db.settings.zestAvailable) {
    db.zestQueue.push({ id: uid('q'), at: nowIso(), by: actor.id, form, attempts: 1, nextRetryAt: backoff(1) });
    audit(db, actor, 'REGISTRATION_QUEUED', 'user', `Employee ID ${form.empId} — ZESt unavailable`);
    return { queued: true };
  }
  const z = findZest(form.empId);
  if (!z) throw new Error('Employee ID not found in ZESt.');
  if (z.zestStatus === 'separated') throw new Error('ZESt shows this employee as separated; registration refused.');
  const user = {
    id: uid('u'), empId: z.empId, name: z.name, agency: z.agency, division: z.division, designation: z.designation,
    email: form.email.trim(), contact: form.contact, roles: form.roles, tradeCleared: !!form.tradeCleared,
    status: 'PENDING', password: null, ndiBound: false, createdAt: nowIso(), activatedAt: null,
    lastLoginAt: null, lastLoginDevice: null, knownDevices: [],
  };
  db.users.push(user);
  audit(db, actor, 'USER_REGISTERED', 'user', `${user.name} (${user.empId}) roles: ${form.roles.join(', ')}`);
  issueActivation(db, user);
  return { user };
}

/** Exponential backoff: 2, 4, 8 … minutes, capped at 1 hour. */
const backoff = (attempts) => new Date(Date.now() + Math.min(2 ** attempts, 60) * 60000).toISOString();

/**
 * Retries queued registrations (FRD BL21). Each retry repeats the full ZESt checks,
 * including "separated". `dueOnly` honours the backoff (used by the scheduler).
 */
export function processZestQueue(db, dueOnly = false) {
  if (!db.settings.zestAvailable || !db.zestQueue.length) return 0;
  const done = [];
  db.zestQueue.forEach((q) => {
    if (dueOnly && q.nextRetryAt && new Date(q.nextRetryAt) > new Date()) return;
    const manager = db.users.find((u) => u.id === q.by && u.status === 'ACTIVE' && u.roles.includes('MANAGER'));
    try {
      if (!manager) throw new Error('The Manager who queued this registration is no longer active.');
      registerUser(db, manager, q.form);
      done.push(q.id);
    } catch (e) {
      q.attempts += 1;
      q.lastError = e.message;
      q.nextRetryAt = backoff(q.attempts);
      audit(db, null, 'REGISTRATION_RETRY_FAILED', 'zest', `Employee ID ${q.form.empId}: ${e.message}`);
    }
  });
  db.zestQueue = db.zestQueue.filter((q) => !done.includes(q.id));
  return done.length;
}

export function retryZestQueue(db, actor) {
  requireManager(actor);
  if (!db.settings.zestAvailable) throw new Error('ZESt is still unavailable. The queue will retry automatically.');
  return processZestQueue(db, false);
}

export function resendActivation(db, actor, userId) {
  requireManager(actor);
  const user = db.users.find((u) => u.id === userId);
  if (user.status !== 'PENDING') throw new Error('Only pending accounts can receive an activation link.');
  issueActivation(db, user);
  audit(db, actor, 'ACTIVATION_RESENT', 'user', `${user.name}; earlier links invalidated`);
}

/** Manager edits (FRD BL5, BL9, BL17). Step-up is enforced in the UI before calling. */
export function updateUser(db, actor, userId, form) {
  requireManager(actor);
  const user = db.users.find((u) => u.id === userId);
  const self = user.id === actor.id;
  if (self && (form.email !== user.email || form.roles.join() !== user.roles.join()))
    throw new Error('You cannot change your own roles or email address.');
  validateRegistration(db, { ...form, empId: user.empId }, user.id);
  const before = { email: user.email, contact: user.contact, roles: user.roles, tradeCleared: user.tradeCleared };
  if (form.email !== user.email || form.contact !== user.contact) {
    sendTemplate(db, 'CONTACT_CHANGED', user.email, { actor: actor.name });
    if (form.email !== user.email) sendTemplate(db, 'CONTACT_CHANGED', form.email, { actor: actor.name });
  }
  Object.assign(user, { email: form.email.trim(), contact: form.contact, roles: form.roles, tradeCleared: !!form.tradeCleared });
  audit(db, actor, 'USER_UPDATED', 'user', user.name, before, { email: user.email, contact: user.contact, roles: user.roles, tradeCleared: user.tradeCleared });
}

export function setUserStatus(db, actor, userId, status) {
  requireManager(actor);
  const user = db.users.find((u) => u.id === userId);
  if (!user.activatedAt) throw new Error('Active/Inactive can only be set on accounts that have been activated.');
  if (user.id === actor.id) throw new Error('You cannot change the status of your own account.');
  const before = user.status;
  user.status = status;
  audit(db, actor, status === 'ACTIVE' ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', 'user', user.name, { status: before }, { status });
}

/** Activation link + NDI identity binding (FRD BL8, BL15, BL16). */
export function activateAccount(db, _actor, token, ndiEmpId, password, confirm) {
  const t = db.activationTokens.find((x) => x.token === token);
  if (!t || t.revoked) throw new Error('This activation link is invalid or has been replaced by a newer link.');
  if (t.used) throw new Error('This activation link has already been used.');
  if (new Date(t.expiresAt) < new Date()) throw new Error('This activation link has expired. Ask the NEP Manager to resend it.');
  const user = db.users.find((u) => u.id === t.userId);
  if (ndiEmpId !== user.empId) {
    audit(db, null, 'ACTIVATION_NDI_MISMATCH', 'user', `${user.empId} vs NDI ${ndiEmpId}`);
    throw new CommitError('The identity returned by Bhutan NDI does not match the employee record from ZESt.');
  }
  if (!user.roles.includes('MANAGER')) {
    const issues = passwordIssues(password);
    if (issues.length) throw new Error(`Password needs ${issues.join(', ')}.`);
    if (password !== confirm) throw new Error('Passwords do not match.');
    user.password = password;
  }
  Object.assign(user, { status: 'ACTIVE', ndiBound: true, activatedAt: nowIso() });
  t.used = true;
  audit(db, user, 'ACCOUNT_ACTIVATED', 'user', `${user.name}; NDI identity bound to Employee ID ${user.empId}`);
  alertManagersTpl(db, 'ACCOUNT_ACTIVATED_ALERT', { name: user.name, empId: user.empId });
}
