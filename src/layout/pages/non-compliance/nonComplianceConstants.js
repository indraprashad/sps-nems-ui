export const NC_STATUS_ACTIVE = 'active';

export const NC_STATUSES = [
  { value: NC_STATUS_ACTIVE, label: 'Active' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const NC_STATUS_COLORS = {
  active: '#dc2626',
  resolved: '#1a6b58',
  closed: '#6b7280',
};

export const NC_STATUS_LABELS = {
  active: 'Active NC',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const NC_SORT_OPTIONS = [
  { value: 'days_overdue', label: 'Days Overdue' },
  { value: 'identified_at', label: 'Identified Date' },
  { value: 'dzongkhag_name', label: 'Dzongkhag' },
  { value: 'farm_type', label: 'Farm Type' },
];

export { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';
