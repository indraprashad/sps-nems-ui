import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/StoreContext';
import { visibleEnquiries } from '../lib/permissions';
import { label, options } from '../lib/masters';
import { isPending, lastActivity, scopeOf } from '../lib/enquiryRules';
import { daysSince, fmtDate } from '../lib/utils';
import { Alert, Card, Field, Input, PageHeader, Select, Table } from '../components/ui';
import { BarList, ColumnChart, Stat } from '../components/charts';
import { spsPath } from '../lib/spsPath';
import { bucketByDate } from '../lib/dateBuckets';

const countBy = (rows, fn) => {
  const m = new Map();
  rows.forEach((r) => { const k = fn(r); m.set(k, (m.get(k) || 0) + 1); });
  return [...m.entries()].map(([k, value]) => ({ label: k, value })).sort((a, b) => b.value - a.value);
};

export default function Dashboard() {
  const { db, me } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ from: '', to: '', originId: '', categoryId: '' });
  const readOnly = !me.roles.some((r) => r !== 'READONLY');
  const small = db.settings.smallCountThreshold;
  /** Small counts suppressed for read-only viewers (FRD 5.5.1.1 BR2 BL7). */
  const show = (n) => (readOnly && n > 0 && n < small ? `<${small}` : n);

  const all = visibleEnquiries(db, me);
  const rows = useMemo(() => all.filter((e) => e.status !== 'DRAFT'
    && (!f.from || e.date >= f.from) && (!f.to || e.date <= f.to)
    && (!f.originId || e.originId === f.originId) && (!f.categoryId || e.categoryId === f.categoryId)), [all, f]);

  const open = rows.filter((e) => e.status === 'OPEN');
  const pending = open.filter((e) => isPending(db, e));
  const drafts = all.filter((e) => e.status === 'DRAFT');
  const staleDrafts = drafts.filter((e) => daysSince(e.receivedAt) >= db.settings.draftHighlightDays);
  // Follows the selected From/To period (FRD 5.5.1).
  const byDate = useMemo(() => bucketByDate(rows, f.from, f.to), [rows, f.from, f.to]);
  const fmt = (items) => items.map((i) => ({ ...i, value: show(i.value) }));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Counts from live records · pending = Open with no follow-up in ${db.settings.pendingFollowUpDays} days`} />
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="From"><Input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="To"><Input type="date" value={f.to} onChange={set('to')} /></Field>
          <Field label="Origin"><Select options={options(db, 'origin')} value={f.originId} onChange={set('originId')} placeholder="All origins" /></Field>
          <Field label="Category"><Select options={options(db, 'category')} value={f.categoryId} onChange={set('categoryId')} placeholder="All categories" /></Field>
        </div>
      </Card>
      {readOnly && <Alert className="mb-4">Counts below {small} are shown as “&lt;{small}”. Trade-sensitive records are excluded unless you are cleared.</Alert>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total registered" value={show(rows.length)} onClick={() => nav(spsPath('/enquiries'))} />
        <Stat label="Open" value={show(open.length)} tone="green" onClick={() => nav(spsPath('/enquiries?tab=OPEN'))} />
        <Stat label="Closed" value={show(rows.length - open.length)} tone="blue" onClick={() => nav(spsPath('/enquiries?tab=CLOSED'))} />
        <Stat label="Pending follow-up" value={show(pending.length)} tone="amber" onClick={() => nav(spsPath('/enquiries?tab=PENDING'))} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Stat label="Drafts" value={show(drafts.length)} sub={staleDrafts.length ? `${staleDrafts.length} older than ${db.settings.draftHighlightDays} days` : 'none stale'} tone={staleDrafts.length ? 'red' : 'slate'} onClick={readOnly ? undefined : () => nav(spsPath('/enquiries?tab=DRAFT'))} />
        <Stat label="Reopened enquiries" value={show(rows.filter((e) => e.reopenCount > 0).length)} />
        <Stat label="Closed without recorded response" value={show(rows.filter((e) => e.status === 'CLOSED' && e.closedWithoutResponse).length)} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Enquiries by origin"><BarList caption="Enquiries by origin" items={fmt(countBy(rows, (e) => label(db, e.originId)))} /></Card>
        <Card title="Domestic / International / Raised by Bhutan"><BarList items={fmt(countBy(rows, (e) => scopeOf(db, e)))} /></Card>
        <Card title="Enquiries by SPS category"><BarList caption="Enquiries by SPS category" items={fmt(countBy(rows, (e) => label(db, e.categoryId)))} /></Card>
        <Card title="Enquiries by country (raising)"><BarList items={fmt(countBy(rows, (e) => label(db, e.countryRaisingId)).slice(0, 8))} /></Card>
        <Card title="Enquiries by country (receiving)"><BarList items={fmt(countBy(rows, (e) => label(db, e.countryReceivingId)).slice(0, 8))} /></Card>
        <Card title={byDate.title} className="lg:col-span-3">{readOnly ? <BarList caption={byDate.title} items={fmt(byDate.items)} /> : <ColumnChart caption={byDate.title} items={byDate.items} />}</Card>
      </div>

      {!readOnly && (
        <Card className="mt-4" title="Pending follow-up actions" bodyClass="">
          <Table label="Pending follow-up actions" rowLabel={(e) => `Open enquiry ${e.ref}`} rows={pending} onRowClick={(e) => nav(spsPath(`/enquiries/${e.id}`))} empty="No pending follow-ups"
            columns={[
              { key: 'ref', label: 'Reference' },
              { key: 'n', label: 'Notification', render: (e) => e.notificationNo || '—' },
              { key: 'o', label: 'Origin', render: (e) => label(db, e.originId) },
              { key: 'l', label: 'Last activity', render: (e) => fmtDate(lastActivity(db, e)) },
              { key: 'd', label: 'Days idle', render: (e) => daysSince(lastActivity(db, e)) },
            ]} />
        </Card>
      )}
    </div>
  );
}
