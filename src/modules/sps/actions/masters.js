import { audit } from '../lib/audit';
import { nowIso, today, uid, ValidationError } from '../lib/utils';
import { typeLabel } from '../lib/masters';
import { can } from '../lib/permissions';

const need = (actor, p) => { if (!can(actor, p)) throw new Error('Only the NEP Manager can change master data and settings.'); };
/** Coded values that drive rules: deactivation allowed only if another value stays active. */
const RULE_TYPES = ['origin', 'actionType', 'role'];
const snap = (m) => ({ name: m.name, code: m.code, parent: m.parentId, active: m.active, effectiveFrom: m.effectiveFrom, effectiveTo: m.effectiveTo });

function validate(db, type, d, excludeId) {
  const f = {};
  if (!d.name?.trim()) f.name = 'Name is required';
  if (type === 'subcategory' && !d.parentId) f.parentId = 'Select the parent category';
  if (!d.effectiveFrom) f.effectiveFrom = 'Effective from date is required';
  const dup = db.masters.some((m) => m.id !== excludeId && m.type === type && m.active
    && m.name.trim().toLowerCase() === d.name?.trim().toLowerCase() && (m.parentId || '') === (d.parentId || ''));
  if (dup) f.name = 'An active value with this name already exists';
  if (Object.keys(f).length) throw new ValidationError(f);
}

export function addMaster(db, actor, type, d) {
  need(actor, 'masters');
  validate(db, type, d);
  const m = {
    id: uid('m'), type, name: d.name.trim(), code: d.code?.trim() || null, parentId: d.parentId || null, active: true,
    effectiveFrom: d.effectiveFrom, effectiveTo: null, sortOrder: Number(d.sortOrder) || 999, createdAt: nowIso(),
  };
  db.masters.push(m);
  audit(db, actor, 'MASTER_ADDED', 'master', `${typeLabel(type)}: ${m.name}`, null, snap(m));
  return m;
}

/**
 * "Edit" never changes meaning in place: a new value is created and the old one is
 * deactivated with an end date, so saved enquiries keep their original label (FRD 5.1 BL5).
 */
export function replaceMaster(db, actor, id, d) {
  need(actor, 'masters');
  const old = db.masters.find((m) => m.id === id);
  validate(db, old.type, d, old.id);
  const before = snap(old);
  old.active = false;
  old.effectiveTo = today();
  const created = addMaster(db, actor, old.type, { ...d, code: d.code ?? old.code });
  created.replaces = old.id;
  old.replacedBy = created.id;
  audit(db, actor, 'MASTER_REPLACED', 'master', `${typeLabel(old.type)}: "${before.name}" → "${created.name}"`, before, snap(created));
}

export function setMasterActive(db, actor, id, active) {
  need(actor, 'masters');
  const m = db.masters.find((x) => x.id === id);
  if (m.type === 'country' && m.code === 'BTN' && !active) throw new Error('Bhutan is used by automatic country assignment and cannot be deactivated.');
  let warning = '';
  if (RULE_TYPES.includes(m.type) && !active && m.code) {
    const others = db.masters.filter((x) => x.type === m.type && x.id !== m.id && x.active);
    if (!others.length) throw new Error(`${m.name} is the last active ${typeLabel(m.type)} value and cannot be deactivated.`);
    if (m.type === 'role' && db.users.some((u) => u.status !== 'INACTIVE' && u.roles.includes(m.code)))
      throw new Error(`Remove the ${m.name} role from all users before deactivating it.`);
    warning = ` — warning: "${m.code}" drives system rules; new records can no longer use it`;
  }
  const before = snap(m);
  m.active = active;
  m.effectiveTo = active ? null : today();
  audit(db, actor, active ? 'MASTER_ACTIVATED' : 'MASTER_DEACTIVATED', 'master', `${typeLabel(m.type)}: ${m.name}${warning}`, before, snap(m));
  return warning ? warning.slice(3) : null;
}

export function setSortOrder(db, actor, id, sortOrder) {
  need(actor, 'masters');
  const m = db.masters.find((x) => x.id === id);
  const before = m.sortOrder;
  m.sortOrder = Number(sortOrder) || 0;
  audit(db, actor, 'MASTER_REORDERED', 'master', `${typeLabel(m.type)}: ${m.name}`, { sortOrder: before }, { sortOrder: m.sortOrder });
}

// Settings moved to actions/settings.js; re-exported for older imports.
export { updateSettings } from './settings';
