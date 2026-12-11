export const MASTER_TYPES = [
  { key: 'origin', label: 'Enquiry Origin' },
  { key: 'source', label: 'Enquiry Source' },
  { key: 'category', label: 'Enquiry Category' },
  { key: 'subcategory', label: 'Enquiry Sub-category', parent: 'category' },
  { key: 'related', label: 'Enquiry Related' },
  { key: 'country', label: 'Country' },
  { key: 'channel', label: 'Communication Channel' },
  { key: 'actionBy', label: 'Action Taken By' },
  { key: 'competentAuthority', label: 'Competent Authority' },
  { key: 'actionType', label: 'Follow-up Action Type' },
  { key: 'wtoNep', label: 'WTO SPS National Enquiry Points' },
  { key: 'verification', label: 'Source Verification Method' },
  { key: 'closureReason', label: 'Closure Reason' },
  { key: 'classification', label: 'Information Classification' },
  { key: 'role', label: 'Role' },
];

export const typeLabel = (key) => MASTER_TYPES.find((t) => t.key === key)?.label || key;

export const byId = (db, id) => db.masters.find((m) => m.id === id);

/** Label of the record the enquiry was saved with — ids are never re-pointed (FRD 5.1 BL5). */
export const label = (db, id) => byId(db, id)?.name || '—';

export const codeOf = (db, id) => byId(db, id)?.code || null;

/** In effect today: active, and the effective-from date has arrived (FRD 5.1 BL5). */
export const inEffect = (m, day = new Date().toISOString().slice(0, 10)) =>
  m.active && (!m.effectiveFrom || m.effectiveFrom <= day) && (!m.effectiveTo || m.effectiveTo >= day);

export function activeOf(db, type, parentId) {
  return db.masters
    .filter((m) => m.type === type && inEffect(m) && (!parentId || m.parentId === parentId))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export const options = (db, type, parentId) =>
  activeOf(db, type, parentId).map((m) => ({ value: m.id, label: m.name }));

export function byCode(db, type, code) {
  const all = db.masters.filter((m) => m.type === type && m.code === code);
  return all.find((m) => m.active) || all[0];
}

export const bhutan = (db) => byCode(db, 'country', 'BTN');
