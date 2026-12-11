// "Enquiries by date for the selected period" (FRD 5.5.1). The bucket size
// follows the length of the From/To range: days up to 31, weeks up to ~4
// months, months beyond. With no range, the last 6 months are shown.
const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);
const parse = (s) => new Date(`${s}T00:00:00Z`);
const mondayOf = (d) => new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY);

export function bucketByDate(rows, fromStr, toStr, dateOf = (r) => r.date) {
  const today = parse(iso(new Date()));
  let to = toStr ? parse(toStr) : today;
  let from = fromStr ? parse(fromStr) : new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 5, 1));
  if (from > to) [from, to] = [to, from];
  const span = Math.round((to - from) / DAY) + 1;
  const unit = span <= 31 ? 'day' : span <= 124 ? 'week' : 'month';

  const buckets = [];
  if (unit === 'day') {
    for (let t = from.getTime(); t <= to.getTime(); t += DAY) {
      const d = new Date(t);
      buckets.push({ start: iso(d), end: iso(d), label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) });
    }
  } else if (unit === 'week') {
    for (let d = mondayOf(from); d <= to; d = new Date(d.getTime() + 7 * DAY)) {
      buckets.push({ start: iso(d), end: iso(new Date(d.getTime() + 6 * DAY)), label: `w/c ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}` });
    }
  } else {
    for (let d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1)); d <= to; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) {
      const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
      buckets.push({ start: iso(d), end: iso(end), label: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }) });
    }
  }
  const lo = iso(from); const hi = iso(to);
  const items = buckets.map((b) => ({
    label: b.label,
    value: rows.filter((r) => { const v = dateOf(r); return v && v >= b.start && v <= b.end && v >= lo && v <= hi; }).length,
  }));
  const perLabel = { day: 'per day', week: 'per week', month: 'per month' }[unit];
  const range = `${parse(lo).toLocaleDateString('en-GB', { timeZone: 'UTC' })} – ${parse(hi).toLocaleDateString('en-GB', { timeZone: 'UTC' })}`;
  return { items, unit, title: `Enquiries by date (${perLabel}, ${range})` };
}
