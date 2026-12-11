import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, X } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { can, visibleEnquiries } from '../../lib/permissions';
import { label, options } from '../../lib/masters';
import { isPending } from '../../lib/enquiryRules';
import { cls, daysSince, fmtDate } from '../../lib/utils';
import { Badge, Button, Card, Field, Input, PageHeader, Select, Table, Tabs } from '../../components/ui';
import StatusBadge from './StatusBadge';
import { spsPath } from '../../lib/spsPath';

const EMPTY = { q: '', notif: '', originId: '', categoryId: '', countryId: '', from: '', to: '' };

export default function EnquiryList() {
  const { db, me } = useStore();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'OPEN';
  const [f, setF] = useState({ ...EMPTY, notif: params.get('notification') || '' });
  const canDrafts = can(me, 'enquiry.create');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const base = visibleEnquiries(db, me);
  const inTab = (e) => ({
    OPEN: e.status === 'OPEN',
    PENDING: isPending(db, e),
    CLOSED: e.status === 'CLOSED',
    DRAFT: e.status === 'DRAFT',
    ALL: e.status !== 'DRAFT',
  }[tab]);
  const match = (e) => {
    const q = f.q.trim().toLowerCase();
    return (!q || [e.ref, e.summary, e.entity].some((v) => v?.toLowerCase().includes(q)))
      && (!f.notif || e.notificationNo?.toLowerCase().includes(f.notif.trim().toLowerCase()))
      && (!f.originId || e.originId === f.originId) && (!f.categoryId || e.categoryId === f.categoryId)
      && (!f.countryId || e.countryRaisingId === f.countryId || e.countryReceivingId === f.countryId)
      && (!f.from || e.date >= f.from) && (!f.to || e.date <= f.to);
  };
  const rows = base.filter((e) => inTab(e) && match(e))
    .sort((a, b) => (b.registeredAt || b.receivedAt).localeCompare(a.registeredAt || a.receivedAt));
  const count = (t) => base.filter((e) => ({ OPEN: e.status === 'OPEN', PENDING: isPending(db, e), CLOSED: e.status === 'CLOSED', DRAFT: e.status === 'DRAFT', ALL: e.status !== 'DRAFT' }[t])).length;

  const tabs = [
    { value: 'OPEN', label: 'Open register' }, { value: 'PENDING', label: 'Pending follow-up' },
    { value: 'CLOSED', label: 'Closed / Archive' }, ...(canDrafts ? [{ value: 'DRAFT', label: 'Drafts' }] : []),
    { value: 'ALL', label: 'All registered' },
  ].map((t) => ({ ...t, count: count(t.value) }));
  const staleDays = db.settings.draftHighlightDays;
  const sameNotif = (n) => base.filter((e) => e.notificationNo && e.notificationNo === n && e.status !== 'DRAFT').length;

  return (
    <div>
      <PageHeader title="Enquiry Register" subtitle="Centralised register of SPS enquiries. Archived records are excluded from the Open register."
        actions={can(me, 'enquiry.create') && <Button icon={FilePlus2} onClick={() => nav(spsPath('/enquiries/new'))}>Register enquiry</Button>} />
      <Tabs label="Enquiry views" tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v })} />
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4 lg:grid-cols-7">
          <Field label="Reference / text" className="lg:col-span-2"><Input value={f.q} onChange={set('q')} placeholder="SPS-2026-… or keyword" /></Field>
          <Field label="Notification No."><Input value={f.notif} onChange={set('notif')} placeholder="G/SPS/N/…" /></Field>
          <Field label="Origin"><Select options={options(db, 'origin')} value={f.originId} onChange={set('originId')} placeholder="All" /></Field>
          <Field label="Category"><Select options={options(db, 'category')} value={f.categoryId} onChange={set('categoryId')} placeholder="All" /></Field>
          <Field label="Country"><Select options={options(db, 'country')} value={f.countryId} onChange={set('countryId')} placeholder="All" /></Field>
          <div className="flex items-end"><Button variant="ghost" icon={X} onClick={() => setF(EMPTY)}>Clear</Button></div>
          <Field label="Date from"><Input type="date" value={f.from} onChange={set('from')} /></Field>
          <Field label="Date to"><Input type="date" value={f.to} onChange={set('to')} /></Field>
        </div>
      </Card>
      <Card bodyClass="">
        <Table label="Enquiries" rowLabel={(e) => `${e.status === 'DRAFT' ? 'Continue draft' : 'Open enquiry'} ${e.ref || ''} ${label(db, e.categoryId) || ''}`.trim()} rows={rows} onRowClick={(e) => nav(spsPath(e.status === 'DRAFT' ? `/enquiries/${e.id}/edit` : `/enquiries/${e.id}`))}
          rowClass={(e) => cls(e.status === 'DRAFT' && daysSince(e.receivedAt) >= staleDays && 'bg-red-50')}
          columns={[
            { key: 'ref', label: 'Reference', render: (e) => <span className="font-mono text-xs">{e.ref || '(draft)'}</span> },
            { key: 'n', label: 'Notification No.', render: (e) => e.notificationNo ? (
              <span className="inline-flex items-center gap-1">
                <button type="button" className="rounded font-mono text-xs text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none" aria-label={`Show all enquiries for notification ${e.notificationNo}`}
                  onClick={(ev) => { ev.stopPropagation(); setF({ ...EMPTY, notif: e.notificationNo }); setParams({ tab: 'ALL' }); }}>{e.notificationNo}</button>
                {sameNotif(e.notificationNo) > 1 && <Badge tone="blue">{sameNotif(e.notificationNo)} linked</Badge>}
              </span>) : '—' },
            { key: 'o', label: 'Origin', render: (e) => label(db, e.originId) },
            { key: 'c', label: 'Category', render: (e) => label(db, e.categoryId) },
            { key: 'cr', label: 'Raising → Receiving', render: (e) => `${label(db, e.countryRaisingId)} → ${label(db, e.countryReceivingId)}` },
            { key: 'd', label: 'Date', render: (e) => fmtDate(e.date) },
            { key: 's', label: 'Status', render: (e) => (
              <span className="flex flex-col gap-1"><StatusBadge e={e} />
                {e.status === 'DRAFT' && daysSince(e.receivedAt) >= staleDays && <Badge tone="red">Draft {daysSince(e.receivedAt)} days old</Badge>}
                {isPending(db, e) && <Badge tone="amber">Pending follow-up</Badge>}
              </span>) },
            { key: 'sum', label: 'Summary', tdClass: 'max-w-xs', render: (e) => <span className="line-clamp-2">{e.summary}</span> },
          ]} />
      </Card>
    </div>
  );
}
