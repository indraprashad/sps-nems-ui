export const ASSESSMENT_TYPES = [
  { value: 'new_assessment', label: 'New Assessment' },
  { value: 'planned', label: 'Planned' },
  { value: 'complaint', label: 'Complaint' },
  { value: 'disease_outbreak', label: 'Disease Outbreak' },
  { value: 'follow_up', label: 'Follow-Up' },
];

export const ASSESSMENT_TYPE_LABEL = Object.fromEntries(
  ASSESSMENT_TYPES.map(t => [t.value, t.label])
);

export const SYNC_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'queued', label: 'Queued' },
  { value: 'syncing', label: 'Syncing' },
  { value: 'synced', label: 'Synced' },
  { value: 'failed', label: 'Failed' },
];

export const SYNC_STATUS_LABEL = Object.fromEntries(
  SYNC_STATUSES.map(s => [s.value, s.label])
);

export const SYNC_STATUS_COLORS = {
  draft: '#6b7280',
  queued: '#d97706',
  syncing: '#0369a1',
  synced: '#1a6b58',
  failed: '#dc2626',
};

export const PPFRS_PUSH_STATUS_LABEL = {
  pending: 'PPFRS Pending',
  success: 'Pushed to PPFRS',
  failed: 'PPFRS Push Failed',
};

export const PPFRS_PUSH_STATUS_COLORS = {
  pending: '#d97706',
  success: '#1a6b58',
  failed: '#dc2626',
};

export const PERFORMANCE_BAND_COLORS = {
  excellent: '#1a6b58',
  good: '#0369a1',
  fair: '#d97706',
  poor: '#dc2626',
};

export const RISK_CATEGORY_COLORS = {
  low: '#1a6b58',
  medium: '#0369a1',
  high: '#dc2626',
};

// BRD §15.5 FR-29 — locality/farm compliance-level bands (5-tier, driven by
// % of assessed fields scoring Good/Excellent): critically_low..high.
export const COMPLIANCE_LEVEL_COLORS = {
  critically_low: '#dc2626',
  very_low: '#ea580c',
  low: '#ca8a04',
  moderate: '#0369a1',
  high: '#1a6b58',
};

export const COMPLIANCE_LEVEL_ORDER = ['critically_low', 'very_low', 'low', 'moderate', 'high'];
export const COMPLIANCE_LEVEL_LABELS = {
  critically_low: 'Critically Low',
  very_low: 'Very Low',
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
};

// BRD §15.5 FR-29 thresholds — % of assessed fields scoring Good/Excellent.
export const COMPLIANCE_LEVEL_RANGES = {
  critically_low: '0–19%',
  very_low: '20–39%',
  low: '40–59%',
  moderate: '60–79%',
  high: '≥80%',
};

export const SCORE_OPTIONS = [
  { value: 0, label: '0 – Poor' },
  { value: 1, label: '1 – Fair' },
  { value: 2, label: '2 – Good' },
  { value: 3, label: '3 – Excellent' },
];

export const SCORE_LABELS = { 0: 'Poor', 1: 'Fair', 2: 'Good', 3: 'Excellent' };
export const SCORE_COLORS = { 0: '#dc2626', 1: '#d97706', 2: '#0369a1', 3: '#1a6b58' };

export const NC_THRESHOLD = 1;

export { FARM_TYPES, FARM_TYPE_LABEL } from '../farm/farmConstants';

export const FARM_CATEGORIES = [
  { value: 'commercial', label: 'Commercial' },
  { value: 'semi_commercial', label: 'Semi-Commercial' },
  { value: 'subsistence', label: 'Subsistence' },
];

export const DOMAIN_LABELS = {
  farm_premise: 'Farm Premise Facility & Practices',
  shed_facility: 'Shed Facility',
  herd_health: 'Herd Health',
  feed_equipment: 'Feed and Equipment Facility',
  record_keeping: 'Record Keeping',
};

export { NC_STATUS_COLORS, NC_STATUS_LABELS } from '../non-compliance/nonComplianceConstants';

export const COMPLIANCE_STATUS_COLORS = {
  compliant: '#1a6b58',
  non_compliant: '#dc2626',
};

export const MAX_EVIDENCE_PHOTOS_PER_ITEM = 2;
export const ALLOWED_EVIDENCE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_EVIDENCE_FILE_MB = 10;

export { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';
export const CHECKLIST_VERSION = '1.0';
