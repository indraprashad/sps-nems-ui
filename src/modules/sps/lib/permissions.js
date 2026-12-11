import { canViewClass } from './classification';

export const PERMS = {
  MANAGER: [
    'dashboard', 'enquiry.view', 'enquiry.create', 'enquiry.edit', 'followup.add', 'enquiry.resolve',
    'reopen.approve', 'reports', 'reports.exportFull', 'users', 'masters', 'settings', 'audit',
  ],
  FOCAL: [
    'dashboard', 'enquiry.view', 'enquiry.create', 'enquiry.edit', 'followup.add', 'enquiry.resolve',
    'reopen.request', 'reports', 'reports.exportFull',
  ],
  READONLY: ['dashboard', 'enquiry.view', 'reports'],
};

/** Plain-language names for the access control matrix (NFR 1.2.3e). */
export const PERM_LABELS = {
  dashboard: 'View dashboard',
  'enquiry.view': 'View and search enquiries',
  'enquiry.create': 'Register enquiries and save drafts',
  'enquiry.edit': 'Edit registered enquiries (with reason)',
  'followup.add': 'Add follow-ups and corrections',
  'enquiry.resolve': 'Resolve and close enquiries',
  'reopen.request': 'Request reopening of a closed enquiry',
  'reopen.approve': 'Approve or reject reopening requests',
  reports: 'Generate reports',
  'reports.exportFull': 'Export any report (not only the summary)',
  users: 'Manage users, access reviews and delegations',
  masters: 'Manage master data and notification templates',
  settings: 'Change system settings and retention rules',
  audit: 'View audit trail, export logs and admin exports',
};

export const ROLE_LABEL = { MANAGER: 'NEP Manager', FOCAL: 'NEP Focal', READONLY: 'Read-only User' };

/** Role combinations rejected at assignment (FRD 5.2.2.2 BL18). Assumption — confirm with BFDA. */
export const INCOMPATIBLE = [
  ['READONLY', 'MANAGER'],
  ['READONLY', 'FOCAL'],
];

export const can = (user, perm) => !!user && user.roles.some((r) => PERMS[r]?.includes(perm));

export function incompatiblePair(roles) {
  return INCOMPATIBLE.find(([a, b]) => roles.includes(a) && roles.includes(b)) || null;
}

/** Classification-based visibility (FRD 5.5.1.1 BL7, 5.5.2.1 BL7; NFR 1.2.1e) — rules in lib/classification. */
export const canSeeEnquiry = (db, user, e) => canViewClass(db, user, e);

export const visibleEnquiries = (db, user) =>
  db.enquiries.filter((e) => canSeeEnquiry(db, user, e));

export {
  canExportClass, canPrintClass, shouldMask, highestClassLabel, HANDLING, LEVELS,
} from './classification';
// Masking helpers live in lib/utils (single source); re-exported for convenience.
export { maskEmail, maskPhone } from './utils';
