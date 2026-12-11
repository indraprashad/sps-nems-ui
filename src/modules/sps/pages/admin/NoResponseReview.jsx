import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAction, useStore } from '../../store/StoreContext';
import { createNoResponseReview, markReviewed, monthLabel, noResponseClosures, previousMonth } from '../../actions/reviews';
import { label } from '../../lib/masters';
import { fmtDate, fmtDateTime } from '../../lib/utils';
import { spsPath } from '../../lib/spsPath';
import { Alert, Badge, Button, Card, ConfirmDialog, Field, PageHeader, Select, Table, Textarea } from '../../components/ui';

/** Monthly sample review of enquiries closed without a response (FRD 5.4.2 BL21). */
export default function NoResponseReview() {
  const { db } = useStore();
  const act = useAction();
  const months = [...new Set([previousMonth(), ...db.noResponseReviews.map((r) => r.month),
    ...db.enquiries.filter((e) => e.closedWithoutResponse && e.closedAt).map((e) => e.closedAt.slice(0, 7))])].sort().reverse();
  const [month, setMonth] = useState(previousMonth());
  const [concern, setConcern] = useState(null);
  const [comment, setComment] = useState('');
  const review = db.noResponseReviews.find((r) => r.month === month);
  const closures = noResponseClosures(db, month);
  const userName = (id) => db.users.find((u) => u.id === id)?.name || '—';

  const raise = () => {
    const res = act(markReviewed, [month, concern.id, 'CONCERN', comment], 'Concern recorded');
    if (res.ok) { setConcern(null); setComment(''); }
  };

  return (
    <div>
      <PageHeader title="No-response Closure Review" subtitle="Each month, a sample of enquiries closed without a response is checked by a Manager who did not close them." />
      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Month"><Select placeholder={null} options={months.map((m) => ({ value: m, label: monthLabel(m) }))} value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
          {!review && <Button onClick={() => act(createNoResponseReview, [month], 'Review created and Managers notified')}>Create review for {monthLabel(month)}</Button>}
        </div>
        {review && (
          <p className="mt-3 text-sm text-slate-700">
            Created {fmtDateTime(review.createdAt)}{review.createdBy ? ` by ${userName(review.createdBy)}` : ' automatically'} ·{' '}
            {review.totalIds.length} closure(s), {review.sampleIds.length} sampled (setting: {db.settings.noResponseSampleSize}) ·{' '}
            {review.notifiedAt ? `Managers notified ${fmtDateTime(review.notifiedAt)}` : 'nothing to notify'} ·{' '}
            {review.completedAt ? <Badge tone="green">Completed</Badge> : <Badge tone="amber">In progress</Badge>}
          </p>
        )}
      </Card>
      {!closures.length && <Alert>No enquiries were closed without a response in {monthLabel(month)}.</Alert>}
      {closures.length > 0 && (
        <Card bodyClass="">
          <Table label={`Closures without response, ${monthLabel(month)}`} rows={closures} columns={[
            { key: 'ref', label: 'Reference', render: (e) => <Link className="font-mono text-xs text-emerald-800 hover:underline" to={spsPath(`/enquiries/${e.id}`)}>{e.ref}</Link> },
            { key: 'c', label: 'Closed', render: (e) => `${fmtDate(e.closedAt)} by ${userName(e.closedBy)}` },
            { key: 'r', label: 'Closure reason', render: (e) => label(db, e.closureReasonId) },
            { key: 'n', label: 'Closure note', render: (e) => <span className="text-xs">{e.closureNote}</span> },
            { key: 's', label: 'Sampled', render: (e) => (review?.sampleIds.includes(e.id) ? <Badge tone="violet">In sample</Badge> : '—') },
            { key: 'd', label: 'Review', render: (e) => {
              const it = review?.items[e.id];
              if (it) return <span className="text-xs"><Badge tone={it.outcome === 'CONCERN' ? 'red' : 'green'}>{it.outcome === 'CONCERN' ? 'Concern' : 'Accepted'}</Badge> {it.byName} · {fmtDateTime(it.at)}{it.comment && ` · ${it.comment}`}</span>;
              if (!review) return '—';
              return (
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => act(markReviewed, [month, e.id, 'OK', ''], 'Closure accepted')}>Accept</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConcern(e)}>Raise concern</Button>
                </div>
              );
            } },
          ]} />
        </Card>
      )}
      <ConfirmDialog open={!!concern} title={`Concern about ${concern?.ref}`} confirmLabel="Record concern" tone="danger"
        message="Describe what is wrong with this closure. You can then ask a Focal to request reopening." onConfirm={raise} onCancel={() => setConcern(null)}>
        <Field label="Concern" required><Textarea value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
      </ConfirmDialog>
    </div>
  );
}
