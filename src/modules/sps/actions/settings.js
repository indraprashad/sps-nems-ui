import { audit } from '../lib/audit';
import { ValidationError } from '../lib/utils';
import { can } from '../lib/permissions';
import { NUMBER_FIELDS, TOGGLES } from '../lib/settingsDefs';

const need = (actor) => { if (!can(actor, 'settings')) throw new Error('Only the NEP Manager can change system settings.'); };

/** Configurable thresholds, schedules and integration switches. Validated, then audited with before/after. */
export function updateSettings(db, actor, next) {
  need(actor);
  const f = {};
  NUMBER_FIELDS.forEach(([k, , , min, max]) => {
    const v = Number(next[k]);
    if (!Number.isFinite(v) || v < min || v > max) f[k] = `Must be between ${min} and ${max}`;
  });
  if (!['daily', 'weekly'].includes(next.zestRecheck)) f.zestRecheck = 'Choose daily or weekly';
  if (Object.keys(f).length) throw new ValidationError(f);

  const before = {};
  const after = {};
  const apply = (k, v) => {
    if (db.settings[k] !== v) { before[k] = db.settings[k]; after[k] = v; }
    db.settings[k] = v;
  };
  NUMBER_FIELDS.forEach(([k]) => apply(k, Number(next[k])));
  apply('zestRecheck', next.zestRecheck);
  TOGGLES.forEach(([k]) => apply(k, !!next[k]));
  if (!Object.keys(after).length) return false;
  audit(db, actor, 'SETTINGS_UPDATED', 'settings', `${Object.keys(after).length} setting(s) changed`, before, after);
  return true;
}

/** Records class → retention periods and legal hold (NFR 1.2.1f). No automatic deletion. */
export function updateRetention(db, actor, rows) {
  need(actor);
  const f = {};
  rows.forEach((r, i) => {
    if (!(Number(r.activeYears) >= 1 && Number(r.activeYears) <= 50)) f[`a${i}`] = '1–50 years';
    if (!(Number(r.archiveYears) >= 0 && Number(r.archiveYears) <= 100)) f[`r${i}`] = '0–100 years';
  });
  if (Object.keys(f).length) throw new ValidationError(f);
  const before = db.retention;
  db.retention = rows.map((r) => ({ ...r, activeYears: Number(r.activeYears), archiveYears: Number(r.archiveYears), legalHold: !!r.legalHold }));
  audit(db, actor, 'RETENTION_UPDATED', 'settings', 'Records retention & disposal schedule', before, db.retention);
}
