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
};

// Unknown codes fall back to "Sentence case" so nothing shows as RAW_CODE.
export const actionLabel = (code) => {
  if (!code) return '';
  if (ACTIONS[code]) return ACTIONS[code];
  const s = String(code).toLowerCase().replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
