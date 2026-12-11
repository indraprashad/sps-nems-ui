import { audit, redeliver } from '../lib/audit';
import { nowIso, ValidationError } from '../lib/utils';
import { can } from '../lib/permissions';
import { placeholdersIn } from '../lib/templates';

/** Edits a notification template (ToR 3.1.4). Only known placeholders are allowed. */
export function updateTemplate(db, actor, key, form) {
  if (!can(actor, 'masters')) throw new Error('Only the NEP Manager can change notification templates.');
  const t = db.templates.find((x) => x.key === key);
  if (!t) throw new Error('Template not found.');
  const f = {};
  if (t.channel === 'email' && !form.subject?.trim()) f.subject = 'Subject is required';
  if (!form.body?.trim()) f.body = 'Message text is required';
  if (t.channel === 'sms' && form.body.length > 160) f.body = 'SMS text must be 160 characters or fewer';
  const unknown = placeholdersIn(`${form.subject} ${form.body}`).filter((p) => !t.vars.includes(p));
  if (unknown.length) f.body = `Unknown placeholder(s): ${unknown.map((p) => `{{${p}}}`).join(', ')}`;
  if (Object.keys(f).length) throw new ValidationError(f);
  const before = { subject: t.subject, body: t.body, active: t.active };
  Object.assign(t, { subject: form.subject?.trim() || t.subject, body: form.body.trim(), active: !!form.active, updatedAt: nowIso(), updatedBy: actor.name });
  audit(db, actor, 'TEMPLATE_UPDATED', 'master', `Notification template ${key}`, before, { subject: t.subject, body: t.body, active: t.active });
}

/** Manual retry of a failed or pending message from the Outbox. */
export function retryMessage(db, actor, id) {
  if (!can(actor, 'settings')) throw new Error('Only the NEP Manager can retry messages.');
  const m = db.outbox.find((x) => x.id === id);
  if (!m || m.status === 'sent') return;
  redeliver(db, m);
  if (m.status !== 'sent') throw new Error(`${m.lastError}. The message will be retried automatically.`);
}
