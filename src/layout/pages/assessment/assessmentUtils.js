import { formatDate, formatDateTime, formatRelativeTime } from '../../../utils/format';

export const fmtDate = d => formatDate(d) ?? '—';

export const fmtDateTime = d => formatDateTime(d) ?? '—';

export const fmtRelative = (d, now) => formatRelativeTime(d, now) ?? '—';

export const shortId = id => id ? `${id.slice(0, 8)}…` : '—';

const pad = n => String(n).padStart(2, '0');

export const toDateTimeLocalValue = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const dateTimeLocalToISOString = (value) => `${value}:00.000`;
