import { Link } from 'react-router-dom';
import { Mail, MessageSquare } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { fmtDateTime } from '../../lib/utils';
import { Badge, Card, PageHeader } from '../../components/ui';
import { spsPath } from '../../lib/spsPath';

/** Demo-only mailbox: shows what the email service / SMS gateway would have sent. */
export default function Outbox({ standalone }) {
  const { db } = useStore();
  return (
    <div>
      <PageHeader title="Email / SMS Outbox (simulated)"
        subtitle="Activation links, reset codes, OTPs and Manager alerts appear here instead of being sent."
        actions={standalone && <Link to={spsPath('/login')} className="text-sm text-emerald-700 hover:underline">← Back to sign in</Link>} />
      <Card bodyClass="divide-y divide-slate-100">
        {db.outbox.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No messages yet.</p>}
        {db.outbox.map((m) => (
          <div key={m.id} className="flex gap-3 p-4">
            <div className="mt-0.5 text-slate-400">{m.channel === 'sms' ? <MessageSquare size={18} /> : <Mail size={18} />}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={m.channel === 'sms' ? 'violet' : 'blue'}>{m.channel.toUpperCase()}</Badge>
                <span className="text-sm font-medium text-slate-800">{m.subject}</span>
                <span className="text-xs text-slate-500">to {m.to} · {fmtDateTime(m.at)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{m.body}</p>
              {m.link && <Link to={spsPath(m.link)} className="mt-1 inline-block text-sm font-medium text-emerald-700 hover:underline">Open link: {m.link}</Link>}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
