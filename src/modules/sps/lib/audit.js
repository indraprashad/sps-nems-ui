import { uid, nowIso } from './utils';
import { sha256Hex } from './sha256sync';
import { sourceLabel } from './device';
import { renderTemplate } from './templates';

const FAILURE_RE = /FAIL|DENIED|MISMATCH|LIMITED|LOCK|REJECT|BLOCKED/;
export const GENESIS = 'GENESIS';

/** Fields covered by the hash, in a fixed order. */
const payload = (a) => JSON.stringify([a.id, a.at, a.userId, a.userName, a.action, a.entity, a.detail,
  a.before ?? null, a.after ?? null, a.source, a.outcome, a.prevHash]);

export const hashEntry = (a) => sha256Hex(payload(a));

// Detached JSON copy, so later changes to the live object can't alter a hashed entry.
const snapshot = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));

/**
 * Append-only audit entry (FRD 5.1 BL6, 5.2.2.2 BL13, 5.2.3.2 BL12; NFR 1.2.4).
 * Each entry stores the previous entry's hash, so any later edit or deletion breaks the chain.
 */
export function audit(db, actor, action, entity, detail = '', before = null, after = null, outcome) {
  const entry = {
    id: uid('au'),
    at: nowIso(),
    userId: actor?.id || null,
    userName: actor?.name || 'System',
    action,
    entity,
    detail,
    before: snapshot(before),
    after: snapshot(after),
    source: sourceLabel(),
    outcome: outcome || (FAILURE_RE.test(action) ? 'failure' : 'success'),
    prevHash: db.audit[0]?.hash || GENESIS,
  };
  entry.hash = hashEntry(entry);
  db.audit.unshift(entry);
  return entry;
}

/** Checks the chain oldest → newest. Returns { ok, checked, brokenAt } (brokenAt = entry id). */
export function verifyAuditChain(db) {
  let prev = GENESIS;
  const list = [...db.audit].reverse();
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.prevHash !== prev || a.hash !== hashEntry(a)) return { ok: false, checked: i, brokenAt: a.id, entry: a };
    prev = a.hash;
  }
  return { ok: true, checked: list.length };
}

/** Rebuilds hashes for entries written before the chain existed (migration only). */
export function rechainAudit(db) {
  let prev = GENESIS;
  [...db.audit].reverse().forEach((a) => {
    a.source ||= 'legacy entry';
    a.outcome ||= FAILURE_RE.test(a.action) ? 'failure' : 'success';
    a.prevHash = prev;
    a.hash = hashEntry(a);
    prev = a.hash;
  });
}

const CLASS_LOGGED = ['CONFIDENTIAL', 'TRADE', 'STRICT'];

/** Logs a view of a Confidential / Trade-sensitive / Strictly Confidential record (NFR 1.2.4a). */
export function auditView(db, actor, enquiry) {
  const code = db.masters.find((m) => m.id === enquiry?.classificationId)?.code;
  if (!enquiry || !CLASS_LOGGED.includes(code)) return null;
  return audit(db, actor, 'RECORD_VIEWED', 'enquiry', `${enquiry.ref || enquiry.id} (${code})`);
}

/** Logs an access-denied attempt (NFR 1.2.4a). */
export const auditDenied = (db, actor, perm, path) =>
  audit(db, actor, 'ACCESS_DENIED', 'session', `${path} requires "${perm}"`, null, null, 'failure');

// ---- Simulated delivery: email service and SMS gateway (outbox) ----

const MAX_ATTEMPTS = 5;

function deliver(db, msg) {
  const up = msg.channel === 'sms' ? db.settings.smsAvailable !== false : db.settings.emailAvailable !== false;
  msg.attempts = (msg.attempts || 0) + 1;
  msg.lastAttemptAt = nowIso();
  if (up) {
    msg.status = 'sent';
    msg.sentAt = msg.lastAttemptAt;
    msg.lastError = null;
    msg.nextRetryAt = null;
  } else {
    msg.status = msg.attempts >= MAX_ATTEMPTS ? 'failed' : 'retry';
    msg.lastError = `${msg.channel === 'sms' ? 'SMS gateway' : 'Mail server'} unavailable`;
    msg.nextRetryAt = msg.status === 'retry' ? new Date(Date.now() + 2 ** msg.attempts * 60000).toISOString() : null;
  }
  return msg;
}

/** Re-attempts one message (used by the scheduler and the Outbox "Retry" button). */
export function redeliver(db, msg) {
  deliver(db, msg);
  audit(db, null, msg.status === 'sent' ? 'MESSAGE_RESENT' : 'MESSAGE_SEND_FAILED', 'outbox', `${msg.subject} → ${msg.to}`);
}

export function sendEmail(db, to, subject, body, link = null, templateKey = null) {
  const msg = deliver(db, { id: uid('mail'), channel: 'email', at: nowIso(), to, subject, body, link, templateKey, status: 'queued' });
  db.outbox.unshift(msg);
  audit(db, null, msg.status === 'sent' ? 'EMAIL_SENT' : 'EMAIL_SEND_FAILED', 'outbox', `${subject} → ${to}`);
  return msg;
}

export function sendSms(db, to, body, templateKey = null) {
  const msg = deliver(db, { id: uid('sms'), channel: 'sms', at: nowIso(), to, subject: 'SMS', body, templateKey, status: 'queued' });
  db.outbox.unshift(msg);
  audit(db, null, msg.status === 'sent' ? 'SMS_SENT' : 'SMS_SEND_FAILED', 'outbox', `SMS → ${to}`);
  return msg;
}

/** Sends a message rendered from a notification template (channel comes from the template). */
export function sendTemplate(db, key, to, vars = {}, link = null) {
  const t = renderTemplate(db, key, vars);
  return t.channel === 'sms' ? sendSms(db, to, t.body, key) : sendEmail(db, to, t.subject, t.body, link, key);
}

export const activeManagers = (db) =>
  db.users.filter((u) => u.roles.includes('MANAGER') && u.status === 'ACTIVE');

export function alertManagers(db, subject, body, exceptId = null) {
  activeManagers(db)
    .filter((m) => m.id !== exceptId)
    .forEach((m) => sendEmail(db, m.email, subject, body));
}

/** Template-driven Manager alert. */
export function alertManagersTpl(db, key, vars = {}, exceptId = null) {
  activeManagers(db)
    .filter((m) => m.id !== exceptId)
    .forEach((m) => sendTemplate(db, key, m.email, vars));
}
