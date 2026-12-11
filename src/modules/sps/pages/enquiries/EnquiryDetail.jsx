import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, FileClock, Pencil, Plus, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { can, canSeeEnquiry } from '../../lib/permissions';
import { isPending } from '../../lib/enquiryRules';
import { decideReopen, requestReopen } from '../../actions/followUps';
import { Alert, Breadcrumbs, Button, Field, Modal, PageHeader, Textarea } from '../../components/ui';
import { myFollowUpDraft } from '../../actions/followUpDrafts';
import { fmtDateTime } from '../../lib/utils';
import useStepUp from '../../components/useStepUp';
import DetailsPanel from './DetailsPanel';
import FollowUpTimeline from './FollowUpTimeline';
import FollowUpModal from './FollowUpModal';
import ResolveModal from './ResolveModal';
import { RecordAudit, ReopenHistory, VersionHistory } from './HistoryPanels';
import { spsPath } from '../../lib/spsPath';
import { auditView } from '../../lib/audit';
import useAuditOnce from '../../components/session/useAuditOnce';

export default function EnquiryDetail() {
  const { id } = useParams();
  const { db, me } = useStore();
  const act = useAction();
  const nav = useNavigate();
  const [modal, setModal] = useState(null);
  const [text, setText] = useState('');
  const [stepUpModal, requireStepUp] = useStepUp();
  const e = db.enquiries.find((x) => x.id === id);
  const visible = !!e && canSeeEnquiry(db, me, e);
  // Views of Confidential / Trade-sensitive / Strictly Confidential records are logged once per visit (NFR 1.2.4a).
  useAuditOnce(visible && me ? `${me.id}:${e.id}` : null, auditView, e);

  if (!visible) return <Alert tone="red">Enquiry not found or you are not cleared to view it.</Alert>;
  if (e.status === 'DRAFT') return <Navigate to={spsPath(`/enquiries/${e.id}/edit`)} replace />;

  const open = e.status === 'OPEN';
  const fuDraft = open ? myFollowUpDraft(db, me, e.id) : null;
  const pendingReq = db.reopenRequests.find((r) => r.enquiryId === e.id && r.status === 'PENDING');
  const requester = pendingReq && db.users.find((u) => u.id === pendingReq.requestedBy);
  const decide = (approve) => requireStepUp(approve ? 'approve a reopening' : 'reject a reopening', () => {
    act(decideReopen, [pendingReq.id, approve, text], approve ? 'Reopened — enquiry is Open again' : 'Reopening rejected');
    setModal(null);
    setText('');
  });

  return (
    <div className="max-w-5xl">
      <PageHeader title={e.ref}
        breadcrumbs={<Breadcrumbs items={[{ label: 'Enquiry Register', to: '/enquiries' }, { label: e.ref }]} />}
        subtitle={e.summary.slice(0, 120) + (e.summary.length > 120 ? '…' : '')}
        actions={<>
          {open && can(me, 'enquiry.edit') && <Button variant="secondary" icon={Pencil} onClick={() => nav(spsPath(`/enquiries/${e.id}/edit`))}>Edit</Button>}
          {open && can(me, 'followup.add') && <Button icon={fuDraft ? FileClock : Plus} onClick={() => setModal({ type: 'fu' })}>{fuDraft ? 'Continue follow-up draft' : 'Add Follow-up'}</Button>}
          {open && can(me, 'enquiry.resolve') && <Button variant="secondary" icon={CheckCircle2} onClick={() => setModal({ type: 'resolve' })}>Mark as Resolved</Button>}
          {!open && can(me, 'reopen.request') && !pendingReq && <Button variant="secondary" icon={RotateCcw} onClick={() => setModal({ type: 'reopen' })}>Request reopening</Button>}
          {pendingReq && can(me, 'reopen.approve') && <Button variant="secondary" icon={ThumbsUp} onClick={() => setModal({ type: 'decide' })}>Review reopening request</Button>}
        </>} />

      {fuDraft && <Alert tone="blue" className="mb-4">You have a follow-up draft saved {fmtDateTime(fuDraft.savedAt)}. It is private to you until you submit it.</Alert>}
      {isPending(db, e) && <Alert tone="amber" className="mb-4">No follow-up recorded in the last {db.settings.pendingFollowUpDays} days — this enquiry is pending follow-up.</Alert>}
      {!open && <Alert tone="blue" className="mb-4">Closed and archived — read-only. Add Follow-up is disabled until a reopening is approved by a Manager.</Alert>}
      {pendingReq && <Alert tone="amber" className="mb-4">Reopening requested by {requester?.name}: “{pendingReq.justification}”. Awaiting approval by a different Manager.</Alert>}

      <DetailsPanel db={db} me={me} e={e} />
      <FollowUpTimeline db={db} enquiry={e} canEdit={open && can(me, 'followup.add')} onCorrect={(f) => setModal({ type: 'fu', correcting: f })} />
      <VersionHistory db={db} e={e} />
      <ReopenHistory db={db} e={e} />
      <RecordAudit db={db} e={e} />

      {modal?.type === 'fu' && <FollowUpModal db={db} enquiry={e} correcting={modal.correcting} onClose={() => setModal(null)} />}
      {modal?.type === 'resolve' && <ResolveModal db={db} enquiry={e} onClose={() => setModal(null)} />}
      <Modal open={modal?.type === 'reopen'} onClose={() => setModal(null)} title={`Request reopening of ${e.ref}`}
        footer={<><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
          <Button disabled={!text.trim()} onClick={() => { if (act(requestReopen, [e.id, text], 'Reopening request sent to Managers').ok) { setModal(null); setText(''); } }}>Submit request</Button></>}>
        <Field label="Justification" required hint="A Manager other than you must approve."><Textarea value={text} onChange={(ev) => setText(ev.target.value)} /></Field>
      </Modal>
      <Modal open={modal?.type === 'decide'} onClose={() => setModal(null)} title="Decide reopening request"
        footer={<><Button variant="danger" icon={ThumbsDown} onClick={() => decide(false)}>Reject</Button><Button icon={ThumbsUp} onClick={() => decide(true)}>Approve & reopen</Button></>}>
        <p className="text-sm text-slate-700"><b>{requester?.name}</b> asked: “{pendingReq?.justification}”</p>
        {pendingReq?.requestedBy === me.id && <Alert tone="red">You raised this request, so you cannot approve it. Another Manager must decide.</Alert>}
        <Field label="Comment (optional)"><Textarea value={text} onChange={(ev) => setText(ev.target.value)} /></Field>
      </Modal>
      {stepUpModal}
    </div>
  );
}
