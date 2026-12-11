export { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';

export const AUDIT_EVENT_TYPES = [
  'LOGIN',
  'LOGOUT',
  'PASSWORD_RESET_REQUEST',
  'PASSWORD_RESET_COMPLETE',
  'PASSWORD_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DEACTIVATED',
  'ROLE_CHANGED',
  'ASSESSMENT_CREATED',
  'ASSESSMENT_UPDATED',
  'SCORE_CALCULATED',
  'FOLLOW_UP_CREATED',
  'CHECKLIST_ITEM_CREATED',
  'CHECKLIST_ITEM_UPDATED',
  'CHECKLIST_ITEM_DELETED',
  'SCORING_GUIDE_UPDATED',
];

export const humanizeEventType = (type) =>
  type ? type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : '—';

export const eventTypeColor = (type = '') => {
  if (type.includes('DELETED') || type.includes('DEACTIVATED')) return '#dc2626';
  if (type.includes('CREATED')) return '#0369a1';
  if (type.includes('UPDATED') || type.includes('CHANGED') || type.includes('CALCULATED')) return '#9333ea';
  if (type.startsWith('LOGIN') || type.startsWith('LOGOUT') || type.startsWith('PASSWORD')) return '#1a6b58';
  return '#6b7280';
};
