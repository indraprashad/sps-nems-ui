/**
 * Business rules held as configuration, not code (ToR 3.1.4 b, NFR 1.4.2c).
 * Each number: [key, label, hint, min, max]. Grouped for the Settings page.
 */
export const NUMBER_GROUPS = [
  ['Enquiries & dashboard', [
    ['draftHighlightDays', 'Highlight drafts older than (days)', 'Drafts past this age are flagged to the Manager and on the dashboard', 1, 90],
    ['pendingFollowUpDays', 'Pending follow-up after (days)', 'Open enquiry with no follow-up for this many days counts as pending', 1, 180],
    ['smallCountThreshold', 'Suppress dashboard counts below', 'For users without access to underlying records', 0, 20],
    ['maxUploadMb', 'Max upload size per file (MB)', 'File type and size checks on upload', 1, 50],
    ['noResponseSampleSize', 'Monthly no-response review sample', 'Closures without response sampled each month for Manager review', 1, 20],
  ]],
  ['Sign-in & sessions', [
    ['lockoutAttempts', 'Lock account after failed attempts', 'Password sign-in only; NDI keeps working', 3, 10],
    ['lockoutMinutes', 'Lockout duration (minutes)', 'How long password sign-in stays locked', 5, 120],
    ['idleTimeoutMin', 'Idle session timeout (minutes)', '15–30 minutes', 15, 30],
    ['absoluteTimeoutHours', 'Absolute session limit (hours)', 'Sign in again after this, even if active', 1, 24],
    ['activationLinkHours', 'Activation link validity (hours)', '24–72 hours; every resend invalidates earlier links', 24, 72],
  ]],
  ['Password reset', [
    ['resetCodeMinutes', 'Reset code lifetime (minutes)', 'Single-use code sent by email', 5, 60],
    ['resetPerAccountLimit', 'Reset requests per account', 'Within the rate-limit window', 1, 10],
    ['resetPerSourceLimit', 'Reset requests per device', 'Within the rate-limit window, across all accounts', 1, 50],
    ['resetWindowMinutes', 'Rate-limit window (minutes)', 'Applies to both reset limits', 5, 120],
  ]],
  ['ZESt & accounts', [
    ['inactiveDisableDays', 'Disable accounts unused for (days)', 'Applied during ZESt re-verification', 30, 365],
    ['zestLookupsPerHour', 'ZESt lookups per user per hour', 'Rate limit on Employee ID lookups', 5, 200],
    ['zestLookupAlertRatio', 'Alert when lookups exceed registrations ×', 'Checked over the last 24 hours', 2, 50],
  ]],
  ['Exports', [
    ['largeExportRows', 'Alert Manager on exports ≥ (rows)', 'Unusually large export threshold', 1, 100000],
  ]],
];

export const NUMBER_FIELDS = NUMBER_GROUPS.flatMap(([, fields]) => fields);

/** Simulated integration switches (demo only). */
export const TOGGLES = [
  ['zestAvailable', 'ZESt is reachable', 'Untick to see registration queue-and-retry. No manual entry fallback is offered.'],
  ['ndiAvailable', 'Bhutan NDI is reachable', 'Untick to see the NDI outage message and Manager fallback.'],
  ['emailAvailable', 'Mail server is reachable', 'Untick to see emails fail and retry in the Outbox.'],
  ['smsAvailable', 'SMS gateway is reachable', 'Untick to see SMS OTPs fail and retry.'],
];

export const DEFAULT_SETTINGS = {
  draftHighlightDays: 7,
  pendingFollowUpDays: 14,
  smallCountThreshold: 3,
  maxUploadMb: 10,
  noResponseSampleSize: 3,
  lockoutAttempts: 5,
  lockoutMinutes: 15,
  idleTimeoutMin: 15,
  absoluteTimeoutHours: 8,
  activationLinkHours: 48,
  resetCodeMinutes: 30,
  resetPerAccountLimit: 3,
  resetPerSourceLimit: 5,
  resetWindowMinutes: 15,
  inactiveDisableDays: 90,
  zestLookupsPerHour: 20,
  zestLookupAlertRatio: 5,
  largeExportRows: 50,
  zestRecheck: 'weekly',
  zestAvailable: true,
  ndiAvailable: true,
  emailAvailable: true,
  smsAvailable: true,
};
