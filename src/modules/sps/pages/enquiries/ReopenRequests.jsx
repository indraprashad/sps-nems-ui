import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/StoreContext';
import { Badge, Card, PageHeader, Table } from '../../components/ui';
import { fmtDateTime } from '../../lib/utils';
import { spsPath } from '../../lib/spsPath';
import { requestStatusLabel, requestStatusTone } from '../../lib/labels';

export default function ReopenRequests() {
  const { db, me } = useStore();
  const nav = useNavigate();
  const name = (id) => db.users.find((u) => u.id === id)?.name || '—';
  const ref = (id) => db.enquiries.find((e) => e.id === id)?.ref;
  const rows = [...db.reopenRequests].sort((a, b) => (a.status === 'PENDING' ? -1 : 1) - (b.status === 'PENDING' ? -1 : 1) || b.at.localeCompare(a.at));
  return (
    <div>
      <PageHeader title="Reopening Requests" subtitle="Approver must be a Manager other than the requester (enforced on save)." />
      <Card bodyClass="">
        <Table rows={rows} onRowClick={(r) => nav(spsPath(`/enquiries/${r.enquiryId}`))} empty="No reopening requests"
          columns={[
            { key: 'ref', label: 'Enquiry', render: (r) => <span className="font-mono text-xs">{ref(r.enquiryId)}</span> },
            { key: 'by', label: 'Requested by', render: (r) => `${name(r.requestedBy)}${r.requestedBy === me.id ? ' (you)' : ''}` },
            { key: 'at', label: 'When', render: (r) => fmtDateTime(r.at) },
            { key: 'j', label: 'Justification', render: (r) => r.justification },
            { key: 's', label: 'Status', render: (r) => <Badge tone={requestStatusTone(r.status)}>{requestStatusLabel(r.status)}</Badge> },
            { key: 'd', label: 'Decided by', render: (r) => (r.decidedBy ? name(r.decidedBy) : '—') },
          ]} />
      </Card>
    </div>
  );
}
