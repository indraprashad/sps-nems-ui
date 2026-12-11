/**
 * Configurable email/SMS notification templates (ToR 3.1.4). Text uses {{placeholders}};
 * the Manager edits them under Administration → Notification Templates.
 */
export const DEFAULT_TEMPLATES = [
  ['ACCOUNT_ACTIVATION', 'email', 'Activate your SPS-NEMS account',
    'Dear {{name}}, your account was registered by the NEP Manager. Click the link to activate (valid {{hours}} hours, single use). You will be asked to sign in with Bhutan NDI.',
    ['name', 'hours']],
  ['ACCOUNT_ACTIVATED_ALERT', 'email', 'SPS-NEMS account activated', '{{name}} ({{empId}}) has activated their account.', ['name', 'empId']],
  ['CONTACT_CHANGED', 'email', 'SPS-NEMS contact details changed', 'The contact details on your SPS-NEMS account were changed by {{actor}}.', ['actor']],
  ['RESET_CODE', 'email', 'SPS-NEMS password reset code', 'Your single-use reset code is {{code}}. It expires in {{minutes}} minutes.', ['code', 'minutes']],
  ['RESET_OTP', 'sms', 'SMS', 'SPS-NEMS OTP: {{otp}}', ['otp']],
  ['PASSWORD_CHANGED', 'email', 'Your SPS-NEMS password was changed', 'If this was not you, contact the NEP Manager immediately.', []],
  ['ACCOUNT_SUSPENDED_ALERT', 'email', 'Account suspended after ZESt re-verification', '{{name}} ({{empId}}) was suspended: {{reason}}.', ['name', 'empId', 'reason']],
  ['ZEST_VOLUME_ALERT', 'email', 'Unusual ZESt lookup volume', '{{lookups}} ZESt lookups but only {{registrations}} registrations in the last 24 hours.', ['lookups', 'registrations']],
  ['LARGE_EXPORT_ALERT', 'email', 'Large report export', '{{actor}} exported {{rows}} rows ({{report}}, {{reportId}}).', ['actor', 'rows', 'report', 'reportId']],
  ['NEW_DEVICE_ALERT', 'email', 'Manager sign-in from a new device', '{{name}} signed in from {{device}}.', ['name', 'device']],
  ['REPEATED_LOCK_ALERT', 'email', 'Account locked repeatedly', 'Employee ID {{empId}} has been locked {{count}} times.', ['empId', 'count']],
  ['REOPEN_REQUESTED', 'email', 'Reopening request awaiting approval', '{{actor}} asked to reopen {{ref}}.', ['actor', 'ref']],
  ['REOPEN_DECIDED', 'email', 'Reopening {{decision}}: {{ref}}', '{{comment}}', ['decision', 'ref', 'comment']],
  ['NO_RESPONSE_REVIEW', 'email', 'Monthly review: closures without response ({{month}})',
    '{{count}} enquiries were closed without a response in {{month}}. {{sample}} have been sampled for your review in SPS-NEMS.', ['month', 'count', 'sample']],
  ['DELEGATION_CREATED', 'email', 'You have been delegated SPS-NEMS duties', '{{from}} delegated their duties to you from {{start}} to {{end}}. Reason: {{reason}}.', ['from', 'start', 'end', 'reason']],
].map(([key, channel, subject, body, vars]) => ({ key, channel, subject, body, vars, active: true, updatedAt: null, updatedBy: null }));

export const TEMPLATE_SAMPLE = {
  name: 'Sonam Dorji', empId: '20210303', hours: 48, actor: 'Karma Wangchuk', code: '482913', minutes: 30, otp: '771204',
  reason: 'long leave', lookups: 18, registrations: 2, rows: 120, report: 'Closed Enquiries Report', reportId: 'RPT-20261211-AB12C',
  device: 'Chrome on Windows', count: 3, ref: 'SPS-2026-K7QM-2HXP', decision: 'approved', comment: 'Approved for new information.',
  month: 'November 2026', sample: 3, from: 'Pema Choden', start: '2026-12-14', end: '2026-12-24',
};

const fill = (text, vars) => String(text).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] ?? `{{${k}}}`));

/** Renders a template by key. Falls back to the built-in text if missing or deactivated. */
export function renderTemplate(db, key, vars = {}) {
  const t = db.templates?.find((x) => x.key === key && x.active) || DEFAULT_TEMPLATES.find((x) => x.key === key);
  if (!t) return { channel: 'email', subject: key, body: Object.entries(vars).map(([k, v]) => `${k}: ${v}`).join('; ') };
  return { channel: t.channel, subject: fill(t.subject, vars), body: fill(t.body, vars) };
}

export const placeholdersIn = (text) => [...new Set([...String(text).matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))];
