import { ClipboardList, AlertTriangle, ShieldAlert } from 'lucide-react';

// Mirrors the backend's NotificationEventType enum (GET /notifications'
// event_type filter) — see docs/schema.dbml in bfda-api. Extend here whenever
// a new event is wired server-side.
export const EVENT_TYPE_META = {
  ASSESSMENT_PLANNED_CREATED: { label: 'Planned Assessment', color: '#0369a1', bg: '#eff6ff', icon: ClipboardList },
  ASSESSMENT_OUTBREAK_CREATED: { label: 'Disease Outbreak', color: '#dc2626', bg: '#fef2f2', icon: ShieldAlert },
  NC_IDENTIFIED: { label: 'Non-Compliance', color: '#d97706', bg: '#fffbeb', icon: AlertTriangle },
};

export const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'ASSESSMENT_PLANNED_CREATED', label: 'Planned' },
  { id: 'ASSESSMENT_OUTBREAK_CREATED', label: 'Outbreak' },
  { id: 'NC_IDENTIFIED', label: 'Non-Compliance' },
];

export const NOTIFICATIONS_PAGE_LIMIT = 20;
