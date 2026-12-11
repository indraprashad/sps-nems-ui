import { useState } from 'react';
import { CornerDownRight, Link2, PencilLine } from 'lucide-react';
import { Badge, Button, Card, Select } from '../../components/ui';
import FileInput from '../../components/FileInput';
import { useAction } from '../../store/StoreContext';
import { changeLink } from '../../actions/followUps';
import { codeOf, label } from '../../lib/masters';
import { cls, fmtDate, fmtDateTime } from '../../lib/utils';

const TONE = { RESPONSE_SENT: 'green', RESPONSE_RECEIVED: 'blue', OTHER: 'gray' };

/** Chronological, append-only follow-up history with relationships (FRD 5.4.2 BR2 BL6, BL7, BL19, BL20). */
export default function FollowUpTimeline({ db, enquiry, canEdit, onCorrect }) {
  const act = useAction();
  const [linking, setLinking] = useState(null);
  const items = db.followUps.filter((f) => f.enquiryId === enquiry.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const byId = (id) => items.find((f) => f.id === id);
  const userName = (id) => db.users.find((u) => u.id === id)?.name || '—';

  return (
    <Card title={`Follow-up history (${items.length})`} className="mb-4">
      {items.length === 0 && <p className="text-sm text-slate-500">No follow-up actions recorded yet.</p>}
      <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
        {items.map((f) => {
          const superseded = !!f.supersededById;
          return (
            <li key={f.id} className={cls('relative', superseded && 'opacity-60')}>
              <span className="absolute top-1.5 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-emerald-600" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-500">{f.fuNo}</span>
                <Badge tone={TONE[codeOf(db, f.actionTypeId)]}>{label(db, f.actionTypeId)}</Badge>
                <span className="text-sm font-medium text-slate-800">
                  {label(db, f.actionById)}{f.competentAuthorityId && ` — ${label(db, f.competentAuthorityId)}`}
                </span>
                <span className="text-xs text-slate-500">Action date {fmtDate(f.date)}</span>
                {f.atRegistration && <Badge>Recorded at registration</Badge>}
                {superseded && <Badge tone="amber">Superseded by {byId(f.supersededById)?.fuNo}</Badge>}
              </div>
              {f.correctsId && (
                <div className="mt-1 text-xs text-amber-800">Correction of {byId(f.correctsId)?.fuNo} — reason: {f.correctionReason}</div>
              )}
              {f.linkedToId && (
                <div className="mt-1 flex items-center gap-1 text-xs text-sky-800"><CornerDownRight size={13} /> Relates to {byId(f.linkedToId)?.fuNo}: “{byId(f.linkedToId)?.summary.slice(0, 70)}…”</div>
              )}
              <p className="mt-1 text-sm whitespace-pre-wrap text-slate-700">{f.summary}</p>
              {f.files.length > 0 && <div className="mt-2"><FileInput files={f.files} disabled /></div>}
              <div className="mt-1 text-xs text-slate-500">Recorded by {userName(f.createdBy)} · system time {fmtDateTime(f.createdAt)}</div>
              {f.linkHistory.length > 1 && (
                <div className="mt-1 text-xs text-slate-500">Link history: {f.linkHistory.map((h) => `${byId(h.to)?.fuNo || 'none'} by ${userName(h.by)} (${fmtDate(h.at)})`).join(' → ')}</div>
              )}
              {canEdit && !superseded && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" icon={PencilLine} onClick={() => onCorrect(f)}>Record correction</Button>
                  {linking === f.id ? (
                    <Select className="w-64 py-1 text-xs" placeholder="No link"
                      options={items.filter((x) => x.id !== f.id).map((x) => ({ value: x.id, label: `${x.fuNo} — ${label(db, x.actionTypeId)}` }))}
                      value={f.linkedToId || ''}
                      onChange={(e) => { act(changeLink, [f.id, e.target.value], 'Link updated'); setLinking(null); }} />
                  ) : (
                    <Button size="sm" variant="ghost" icon={Link2} onClick={() => setLinking(f.id)}>Change link</Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
