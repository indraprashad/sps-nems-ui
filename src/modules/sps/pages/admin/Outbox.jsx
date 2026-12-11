import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageSquare, RefreshCw } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { retryMessage } from '../../actions/templates';
import { can } from '../../lib/permissions';
import { fmtDateTime } from '../../lib/utils';
import { Alert, Badge, Button, Card, PageHeader, Select } from '../../components/ui';
import { spsPath } from '../../lib/spsPath';

const STATUS = {
  sent: ['green', 'Sent'], queued: ['gray', 'Queued'], retry: ['amber', 'Failed – will retry'], failed: ['red', 'Failed'],
};

/** Demo mailbox: what the email service / SMS gateway would have sent, with delivery status (NFR App V #8). */
export default function Outbox({ standalone }) {
  const { db, me } = useStore();
  const act = useAction();
  const [status, setStatus] = useState('');
  const list = db.outbox.filter((m) => !status || (m.status || 'sent') === status);
  const down = [!db.settings.emailAvailable && 'mail server', !db.settings.smsAvailable && 'SMS gateway'].filter(Boolean);
  const canRetry = can(me, 'settings');
  return (
    <div>
      <PageHeader title="Email / SMS Outbox (simulated)"
        subtitle="Activation links, reset codes, OTPs and Manager alerts appear here instead of being sent."
        actions={standalone
          ? <Link to={spsPath('/login')} className="text-sm text-emerald-800 hover:underline">← Back to sign in</Link>
          : <Select className="max-w-[200px]" aria-label="Filter by delivery status" placeholder="All statuses" value={status} onChange={(e) => setStatus(e.target.value)}
              options={Object.entries(STATUS).map(([value, [, label]]) => ({ value, label }))} />} />
      {down.length > 0 && <Alert tone="amber" className="mb-4">The {down.join(' and ')} {down.length > 1 ? 'are' : 'is'} switched off in System Settings. New messages fail and are retried automatically with increasing delays.</Alert>}
      <Card bodyClass="divide-y divide-slate-100">
        {list.length === 0 && <p className="p-6 text-center text-sm text-slate-600">No messages.</p>}
        {list.map((m) => {
          const [tone, text] = STATUS[m.status || 'sent'];
          return (
            <div key={m.id} className="flex gap-3 p-4">
              <div className="mt-0.5 text-slate-500" aria-hidden="true">{m.channel === 'sms' ? <MessageSquare size={18} /> : <Mail size={18} />}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={m.channel === 'sms' ? 'violet' : 'blue'}>{m.channel.toUpperCase()}</Badge>
                  <Badge tone={tone}>{text}</Badge>
                  <span className="text-sm font-medium text-slate-800">{m.subject}</span>
                  <span className="text-xs text-slate-600">to {m.to} · {fmtDateTime(m.at)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{m.body}</p>
                {m.link && <Link to={spsPath(m.link)} className="mt-1 inline-block text-sm font-medium text-emerald-800 hover:underline">Open link: {m.link}</Link>}
                <p className="mt-1 text-xs text-slate-600">
                  Attempts: {m.attempts ?? 1}{m.sentAt && ` · delivered ${fmtDateTime(m.sentAt)}`}
                  {m.lastError && m.status !== 'sent' && ` · ${m.lastError}`}
                  {m.nextRetryAt && m.status === 'retry' && ` · next retry ${fmtDateTime(m.nextRetryAt)}`}
                  {m.templateKey && ` · template ${m.templateKey}`}
                </p>
              </div>
              {canRetry && m.status && m.status !== 'sent' && (
                <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => act(retryMessage, [m.id], 'Message delivered')}>Retry now</Button>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
