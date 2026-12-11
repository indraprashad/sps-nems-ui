/**
 * Data classification and handling rules (NFR 1.2.1 d/e).
 * Four levels: Public < Internal < Confidential < Strictly Confidential.
 * "Trade-sensitive" (FRD) is kept as a handling caveat on the Confidential level: it is
 * Confidential data that only trade-cleared users may see or export. This keeps existing
 * records valid while matching the NFR's 4-level scheme.
 */
export const LEVELS = [
  { code: 'PUBLIC', label: 'Public', rank: 0 },
  { code: 'INTERNAL', label: 'Internal', rank: 1 },
  { code: 'CONFIDENTIAL', label: 'Confidential', rank: 2 },
  { code: 'TRADE', label: 'Confidential – Trade-sensitive', rank: 2, caveat: 'Trade-sensitive' },
  { code: 'STRICT', label: 'Strictly Confidential', rank: 3 },
];

const isManager = (u) => u?.roles.includes('MANAGER');
const isFocal = (u) => u?.roles.includes('FOCAL');
const isReadOnly = (u) => !!u && !isManager(u) && !isFocal(u);

/** Who may view / export / print each class, and whether contact details are masked. */
export const HANDLING = {
  PUBLIC: { view: () => true, export: () => true, print: () => true, mask: false, note: 'No restrictions.' },
  INTERNAL: { view: () => true, export: () => true, print: () => true, mask: false, note: 'BFDA staff only; not for public release.' },
  CONFIDENTIAL: {
    view: () => true, export: (u) => !isReadOnly(u), print: (u) => !isReadOnly(u), mask: true,
    note: 'Read-only users see it with contact details masked and cannot export or print it.',
  },
  TRADE: {
    view: (u) => !!u?.tradeCleared, export: (u) => !!u?.tradeCleared && !isReadOnly(u), print: (u) => !!u?.tradeCleared, mask: true,
    note: 'Trade-cleared users only; excluded from everyone else’s lists, dashboards and exports.',
  },
  STRICT: {
    view: (u) => isManager(u) || (isFocal(u) && !!u.tradeCleared), export: (u) => isManager(u), print: (u) => isManager(u), mask: true,
    note: 'Managers, and trade-cleared Focals for viewing only. Export and print by Managers only.',
  },
};

export const levelOf = (code) => LEVELS.find((l) => l.code === code) || LEVELS[1];

export const classCodeOf = (db, e) => db.masters.find((m) => m.id === e?.classificationId)?.code || 'INTERNAL';

const rule = (db, e) => HANDLING[classCodeOf(db, e)] || HANDLING.INTERNAL;

export const canViewClass = (db, user, e) => !!user && rule(db, e).view(user);
export const canExportClass = (db, user, e) => !!user && rule(db, e).export(user);
export const canPrintClass = (db, user, e) => !!user && rule(db, e).print(user);
export const shouldMask = (db, user, e) => rule(db, e).mask && !isManager(user) && !isFocal(user);

/** Highest classification among records, as a label for report stamps. */
export function highestClassLabel(db, enquiries) {
  if (!enquiries.length) return 'Internal';
  const codes = [...new Set(enquiries.map((e) => classCodeOf(db, e)))];
  const top = codes.map(levelOf).sort((a, b) => b.rank - a.rank || (b.caveat ? 1 : 0) - (a.caveat ? 1 : 0))[0];
  return top.label;
}

export const maskEmail = (s = '') => s.replace(/^(.).*(@.*)$/, (_, a, d) => `${a}•••${d}`);
export const maskPhone = (s = '') => (s.length > 2 ? `${'•'.repeat(s.length - 2)}${s.slice(-2)}` : s);
