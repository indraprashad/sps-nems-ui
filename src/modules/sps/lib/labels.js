// Plain-language labels for status values and audit action codes (NFR 1.3.1d).
const REQUEST_STATUS = { PENDING: 'Awaiting decision', APPROVED: 'Approved', REJECTED: 'Rejected' };
export const requestStatusLabel = (s) => REQUEST_STATUS[s] ?? s;
export const requestStatusTone = (s) => ({ APPROVED: 'green', REJECTED: 'red' }[s] ?? 'amber');

const ENQUIRY_STATUS = { DRAFT: 'Draft', OPEN: 'Open', CLOSED: 'Closed' };
export const enquiryStatusLabel = (s) => ENQUIRY_STATUS[s] ?? s;

const ACTIONS = {
  DRAFT_CREATED: 'Draft created',
  DRAFT_UPDATED: 'Draft updated',
  ENQUIRY_REGISTERED: 'Enquiry registered',
  ENQUIRY_UPDATED: 'Enquiry edited (new version)',
  ENQUIRY_CLOSED: 'Enquiry resolved and closed',
  FOLLOWUP_ADDED: 'Follow-up added',
  FOLLOWUP_CORRECTED: 'Follow-up corrected',
  FOLLOWUP_LINK_CHANGED: 'Follow-up link changed',
  FOLLOWUP_DRAFT_SAVED: 'Follow-up draft saved',
  FOLLOWUP_DRAFT_DISCARDED: 'Follow-up draft discarded',
  REOPEN_REQUESTED: 'Reopening requested',
  REOPEN_APPROVED: 'Reopening approved',
  REOPEN_REJECTED: 'Reopening rejected',
  CONTACT_REVEALED: 'Contact details revealed',
  // Sign-in & sessions
  LOGIN_SUCCESS: 'Signed in',
  LOGIN_FAILED: 'Sign-in failed',
  LOGIN_BLOCKED_LOCKED: 'Sign-in blocked (account locked)',
  LOGIN_CHALLENGE_FAILED: 'Sign-in challenge failed',
  LOGIN_DENIED_STATUS: 'Sign-in refused (account not active)',
  ACCOUNT_LOCKED: 'Account locked after failed attempts',
  LOGOUT: 'Signed out',
  SESSION_TIMEOUT: 'Signed out after inactivity',
  SESSION_ENDED: 'Session ended',
  STEP_UP_SUCCESS: 'Identity re-confirmed',
  STEP_UP_FAILED: 'Identity re-confirmation failed',
  ACCESS_DENIED: 'Access denied',
  RECORD_VIEWED: 'Restricted record viewed',
  // Users & access
  USER_REGISTERED: 'User registered',
  USER_UPDATED: 'User details changed',
  USER_ACTIVATED: 'User set to Active',
  USER_DEACTIVATED: 'User deactivated',
  USER_SUSPENDED: 'User suspended (ZESt)',
  USER_DISABLED_UNUSED: 'User disabled (unused)',
  ACCOUNT_ACTIVATED: 'Account activated',
  ACTIVATION_RESENT: 'Activation link resent',
  ACTIVATION_NDI_MISMATCH: 'Activation refused (NDI identity mismatch)',
  ACCESS_REVIEW_STARTED: 'Access review started',
  ACCESS_REVIEW_CLOSED: 'Access review closed',
  ACCESS_CONFIRMED: 'Access confirmed',
  ACCESS_REVOKED: 'Access revoked',
  DELEGATION_CREATED: 'Delegation recorded',
  DELEGATION_REVOKED: 'Delegation revoked',
  // Passwords
  PASSWORD_RESET: 'Password reset',
  RESET_REQUESTED: 'Password reset requested',
  RESET_RATE_LIMITED: 'Password reset blocked (too many requests)',
  RESET_MFA_FAILED: 'Password reset second factor failed',
  // ZESt
  ZEST_LOOKUP: 'ZESt lookup',
  ZEST_LOOKUP_RATE_LIMITED: 'ZESt lookup blocked (hourly limit)',
  ZEST_VOLUME_ALERT: 'Unusual ZESt lookup volume',
  ZEST_PROFILE_SYNC: 'Profile updated from ZESt',
  ZEST_REVERIFY_RUN: 'ZESt re-verification run',
  ZEST_AVAILABLE: 'ZESt reachable again',
  ZEST_UNAVAILABLE: 'ZESt unavailable',
  REGISTRATION_QUEUED: 'Registration queued (ZESt down)',
  REGISTRATION_RETRY_FAILED: 'Queued registration retry failed',
  REGISTRATION_QUEUE_PROCESSED: 'Queued registrations completed',
  // Masters, templates & settings
  MASTER_ADDED: 'Master value added',
  MASTER_REPLACED: 'Master value replaced',
  MASTER_ACTIVATED: 'Master value activated',
  MASTER_DEACTIVATED: 'Master value deactivated',
  MASTER_REORDERED: 'Master value reordered',
  TEMPLATE_UPDATED: 'Notification template changed',
  SETTINGS_UPDATED: 'System settings changed',
  RETENTION_UPDATED: 'Retention schedule changed',
  // Reports, exports & data
  REPORT_GENERATED: 'Report generated',
  REPORT_EXPORTED: 'Report exported',
  AUDIT_LOG_EXPORTED: 'Audit log exported',
  ADMIN_EXPORT: 'Admin data exported',
  DATA_MIGRATED: 'Legacy records imported',
  NO_RESPONSE_REVIEW_CREATED: 'No-response closure review created',
  NO_RESPONSE_REVIEWED: 'No-response closure accepted',
  NO_RESPONSE_CONCERN: 'Concern raised on a no-response closure',
  // Messages
  EMAIL_SENT: 'Email sent',
  EMAIL_SEND_FAILED: 'Email failed (will retry)',
  SMS_SENT: 'SMS sent',
  SMS_SEND_FAILED: 'SMS failed (will retry)',
  MESSAGE_RESENT: 'Message delivered on retry',
  MESSAGE_SEND_FAILED: 'Message retry failed',
};

// Unknown codes fall back to "Sentence case" so nothing shows as RAW_CODE.
export const actionLabel = (code) => {
  if (!code) return '';
  if (ACTIONS[code]) return ACTIONS[code];
  const s = String(code).toLowerCase().replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
