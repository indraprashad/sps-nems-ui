/** Before → after rows for an audit entry, in plain language (no raw JSON). */
const LABELS = {
  name: 'Name', code: 'Code', parent: 'Parent', active: 'Active', effectiveFrom: 'Effective from', effectiveTo: 'Effective to',
  sortOrder: 'Order', email: 'Email', contact: 'Contact', roles: 'Roles', tradeCleared: 'Trade-cleared', status: 'Status',
  subject: 'Subject', body: 'Message', designation: 'Designation', division: 'Division',
};

const human = (k) => LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const show = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.length ? v.map(show).join(', ') : '—';
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${human(k)}: ${show(x)}`).join('; ');
  return String(v);
};

export function diffRows(before, after) {
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  if (!isObj(before) && !isObj(after)) return before == null && after == null ? [] : [{ field: 'Value', from: show(before), to: show(after) }];
  const keys = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])];
  return keys
    .filter((k) => JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k]))
    .map((k) => ({ field: human(k), from: show(before?.[k]), to: show(after?.[k]) }));
}
