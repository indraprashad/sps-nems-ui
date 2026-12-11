export const FARM_TYPES = [
  { value: 'poultry_farm', label: 'Poultry Farm' },
  { value: 'pig_farm', label: 'Pig Farm' },
];

export const FARM_TYPE_LABEL = Object.fromEntries(
  FARM_TYPES.map(t => [t.value, t.label])
);

export const FARM_STATES = [
  { value: 'drafted', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'resubmitted', label: 'Resubmitted' },
  { value: 'requested', label: 'Requested' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'reviewer', label: 'Reviewer' },
  { value: 'verified', label: 'Verified' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'closed', label: 'Closed' },
  { value: 'deregistered', label: 'Deregistered' },
  { value: 'registered', label: 'Registered' },
  { value: 're_registered', label: 'Re-registered' },
  { value: 'pending', label: 'Pending' },
];

export const STATE_COLORS = {
  drafted: '#6b7280',
  submitted: '#0369a1',
  assigned: '#0369a1',
  approved: '#1a6b58',
  rejected: '#dc2626',
  pending: '#d97706',
  verified: '#7c3aed',
  deregistered: '#9a3412',
};

export const ASSESSMENT_YEAR_STATUSES = [
  { value: 'not_assessed', label: 'Not Assessed' },
  { value: 'routine', label: 'Routine' },
  { value: 'assessed', label: 'Assessed' },
];

export const ASSESSMENT_YEAR_STATUS_LABEL = Object.fromEntries(
  ASSESSMENT_YEAR_STATUSES.map(s => [s.value, s.label])
);

export const ASSESSMENT_YEAR_STATUS_COLORS = {
  not_assessed: '#dc2626',
  routine: '#d97706',
  assessed: '#1a6b58',
};

export { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';
