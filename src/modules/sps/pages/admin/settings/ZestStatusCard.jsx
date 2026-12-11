import { RefreshCw } from 'lucide-react';
import { useAction, useStore } from '../../../store/StoreContext';
import { runZestReverify } from '../../../actions/zestReverify';
import { nextZestRun } from '../../../lib/scheduler';
import { fmtDateTime } from '../../../lib/utils';
import { Badge, Button, Card } from '../../../components/ui';

/** Scheduled ZESt re-verification and availability monitor (FRD 5.2.2.2 BL19, BL21, BL22). */
export default function ZestStatusCard() {
  const { db } = useStore();
  const act = useAction();
  const j = db.jobs || {};
  const s = j.zestLastSummary;
  const runNow = () => act(runZestReverify, [], 'ZESt re-verification completed');
  return (
    <Card title="ZESt re-verification & availability" className="mb-4"
      actions={<Button size="sm" variant="secondary" icon={RefreshCw} disabled={!db.settings.zestAvailable} onClick={runNow}>Run now</Button>}>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-slate-600">Schedule</dt><dd className="capitalize">{db.settings.zestRecheck}</dd></div>
        <div><dt className="text-xs text-slate-600">ZESt status now</dt><dd>{db.settings.zestAvailable ? <Badge tone="green">Reachable</Badge> : <Badge tone="red">Unavailable</Badge>}</dd></div>
        <div><dt className="text-xs text-slate-600">Last run</dt><dd>{j.zestLastRun ? fmtDateTime(j.zestLastRun) : 'Never'}</dd></div>
        <div><dt className="text-xs text-slate-600">Next run</dt><dd>{fmtDateTime(nextZestRun(db))}{!db.settings.zestAvailable && ' (waits for ZESt)'}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-slate-600">Last result</dt>
          <dd>{s ? `Checked ${s.checked}: ${s.updated} profile(s) updated, ${s.suspended} suspended, ${s.disabled} disabled as unused` : '—'}
            {j.zestLastError && <span className="ml-2 text-red-700">Last attempt failed: {j.zestLastError}</span>}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-slate-600">Queued registrations</dt>
          <dd>{db.zestQueue.length ? db.zestQueue.map((q) => `${q.form.empId} (attempt ${q.attempts}, next ${fmtDateTime(q.nextRetryAt)})`).join('; ') : 'None'}</dd></div>
      </dl>
      <h3 className="mt-4 mb-1 text-xs font-semibold text-slate-700 uppercase">Availability history</h3>
      <ul className="divide-y divide-slate-100 text-sm">
        {(db.zestStatusLog || []).slice(0, 8).map((x) => (
          <li key={x.at} className="flex justify-between py-1"><span>{fmtDateTime(x.at)}</span>
            {x.available ? <Badge tone="green">Reachable</Badge> : <Badge tone="red">Unavailable</Badge>}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-600">Jobs run automatically while SPS-NEMS is open (checked every minute; missed runs catch up on the next visit). In production this is a server schedule.</p>
    </Card>
  );
}
