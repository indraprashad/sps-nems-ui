import { parseAsBhutanTime } from '../../../utils/format';

export const fmtTime = (iso) => {
  const d = parseAsBhutanTime(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const dateGroupKey = (d, diffDays) => {
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
};

export const groupByDate = (items) => {
  const groups = {};
  items.forEach(n => {
    const d = parseAsBhutanTime(n.created_at);
    const now = new Date();
    const diffDays = Math.floor((now - d) / 86400000);
    const key = dateGroupKey(d, diffDays);
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  });
  return groups;
};
