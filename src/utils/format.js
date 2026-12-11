export const formatDate = (val) => {
  if (!val) return null;
  return new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatDateTime = (val) => {
  if (!val) return null;
  return new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
};

export const titleCase = (val) => {
  if (!val) return null;
  return val.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

const BHUTAN_OFFSET = '+06:00';
const HAS_TZ = /Z$|[+-]\d{2}:\d{2}$/;

// Backend timestamps are naive (no timezone suffix) but represent Bhutan local time.
// Without this, `new Date(val)` would read them as the viewer's own browser timezone.
export const parseAsBhutanTime = (val) => new Date(HAS_TZ.test(val) ? val : `${val}${BHUTAN_OFFSET}`);

export const formatRelativeTime = (val, now = Date.now()) => {
  if (!val) return null;
  const date = parseAsBhutanTime(val);
  if (isNaN(date.getTime())) return null;

  const diffSec = Math.round((now - date.getTime()) / 1000);
  const future = diffSec < 0;
  const abs = Math.abs(diffSec);
  if (abs < 60) return 'just now';

  const UNITS = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  const [unit, secs] = UNITS.find(([, s]) => abs >= s);
  const n = Math.floor(abs / secs);
  const plural = n === 1 ? '' : 's';
  if (future) return `in ${n} ${unit}${plural}`;
  return `${n} ${unit}${plural} ago`;
};
