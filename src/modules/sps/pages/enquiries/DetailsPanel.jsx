import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';
import FileInput from '../../components/FileInput';
import { label } from '../../lib/masters';
import { channelLabel, dateLabel, originCode, scopeOf } from '../../lib/enquiryRules';
import { canSeeEnquiry } from '../../lib/permissions';
import { fmtDate, fmtDateTime } from '../../lib/utils';
import StatusBadge from './StatusBadge';
import { spsPath } from '../../lib/spsPath';

const Row = ({ k, v }) => (
  <div>
    <dt className="text-xs font-medium text-slate-500">{k}</dt>
    <dd className="mt-0.5 text-sm text-slate-800">{v || '—'}</dd>
  </div>
);

export default function DetailsPanel({ db, me, e }) {
  const userName = (id) => db.users.find((u) => u.id === id)?.name || '—';
  const o = originCode(db, e);
  const siblings = e.notificationNo
    ? db.enquiries.filter((x) => x.id !== e.id && x.notificationNo === e.notificationNo && x.status !== 'DRAFT')
    : [];
  return (
    <>
      <Card title="Enquiry details" className="mb-4">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Row k="Reference No." v={<span className="font-mono">{e.ref}</span>} />
          <Row k="Status" v={<StatusBadge e={e} />} />
          <Row k="Enquiry Origin" v={label(db, e.originId)} />
          <Row k="Scope" v={scopeOf(db, e)} />
          {o === 'OTHER' && <Row k="Enquiry Source" v={label(db, e.sourceId)} />}
          {o === 'OTHER' && <Row k="Entity Raising Enquiry" v={e.entity} />}
          <Row k="Category / Sub-category" v={`${label(db, e.categoryId)}${e.subcategoryId ? ` / ${label(db, e.subcategoryId)}` : ''}`} />
          <Row k="Enquiry Related" v={label(db, e.relatedId)} />
          <Row k="Country Raising" v={label(db, e.countryRaisingId)} />
          <Row k="Country Receiving" v={label(db, e.countryReceivingId)} />
          <Row k={dateLabel(db, e)} v={fmtDate(e.date)} />
          <Row k={channelLabel(db, e)} v={label(db, e.channelId)} />
          {e.notificationNo && <Row k="Notification No." v={<span className="font-mono">{e.notificationNo}</span>} />}
          {e.wtoNepId && <Row k="WTO Enquiry Point" v={label(db, e.wtoNepId)} />}
          <Row k="Source verification" v={e.verificationId ? label(db, e.verificationId) : '—'} />
          <Row k="Classification" v={label(db, e.classificationId)} />
          <Row k="System receipt time" v={fmtDateTime(e.receivedAt)} />
          <Row k="Registered" v={`${fmtDateTime(e.registeredAt)} by ${userName(e.registeredBy)}`} />
          {e.migrated && <Row k="Migrated from" v={`${e.sourceFileRef} — excluded from timeliness`} />}
          {e.status === 'CLOSED' && <Row k="Closed" v={`${fmtDateTime(e.closedAt)} by ${userName(e.closedBy)}`} />}
          {e.status === 'CLOSED' && <Row k="Closure reason" v={e.closureReasonId ? label(db, e.closureReasonId) : 'Response sent'} />}
          {e.status === 'CLOSED' && <Row k="Closure note" v={e.closureNote} />}
        </dl>
        <div className="mt-4 border-t border-slate-100 pt-3">
          <dt className="text-xs font-medium text-slate-500">Summary of enquiry request</dt>
          <dd className="mt-1 text-sm whitespace-pre-wrap text-slate-800">{e.summary}</dd>
        </div>
      </Card>

      {(e.notificationFiles.length > 0 || e.supportingFiles.length > 0) && (
        <Card title="Attachments" className="mb-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div><div className="mb-1 text-xs font-medium text-slate-500">Notification files</div><FileInput files={e.notificationFiles} disabled /></div>
            <div><div className="mb-1 text-xs font-medium text-slate-500">Supporting documents</div><FileInput files={e.supportingFiles} disabled /></div>
          </div>
        </Card>
      )}

      {siblings.length > 0 && (
        <Card title={`Other enquiries linked to ${e.notificationNo}`} className="mb-4">
          <ul className="space-y-1 text-sm">
            {siblings.map((s) => (
              <li key={s.id}>
                {canSeeEnquiry(db, me, s)
                  ? <Link className="font-mono text-emerald-700 hover:underline" to={spsPath(`/enquiries/${s.id}`)}>{s.ref}</Link>
                  : <span className="font-mono text-slate-600">restricted record</span>}
                <span className="text-slate-500"> · {label(db, s.countryRaisingId)} → {label(db, s.countryReceivingId)} · {s.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
