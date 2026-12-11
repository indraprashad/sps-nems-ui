import { useRef, useState } from 'react';
import { Paperclip, Trash2 } from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { useToast } from './Toast';
import { fmtDateTime, nowIso, sha256, uid } from '../lib/utils';

const ALLOWED = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg'];

/**
 * Multi-file upload with type/size checks; stores a SHA-256 hash and the attaching user
 * for every file (FRD 5.3.3 Notification File). Content itself is not persisted in the demo.
 */
export default function FileInput({ files = [], onChange, disabled, removable = true }) {
  const { db, me } = useStore();
  const toast = useToast();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const maxMb = db.settings.maxUploadMb;

  const pick = async (list) => {
    setBusy(true);
    const added = [];
    for (const file of list) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!ALLOWED.includes(ext)) { toast(`${file.name}: type .${ext} is not allowed`, 'red'); continue; }
      if (file.size > maxMb * 1024 * 1024) { toast(`${file.name}: larger than ${maxMb} MB`, 'red'); continue; }
      const hash = await sha256(file);
      if ([...files, ...added].some((f) => f.hash === hash)) { toast(`${file.name}: already attached`, 'amber'); continue; }
      added.push({ id: uid('file'), name: file.name, size: file.size, type: ext, hash, by: me.id, byName: me.name, at: nowIso(), storedAs: `${uid('obj')}.${ext}` });
    }
    setBusy(false);
    if (added.length) onChange([...files, ...added]);
    if (ref.current) ref.current.value = '';
  };

  return (
    <div>
      {!disabled && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 hover:border-emerald-500">
          <Paperclip size={16} /> {busy ? 'Hashing…' : `Attach files (PDF, Word, Excel, image · max ${maxMb} MB each)`}
          <input ref={ref} type="file" multiple className="hidden" onChange={(e) => pick([...e.target.files])}
            accept={ALLOWED.map((x) => `.${x}`).join(',')} />
        </label>
      )}
      {files.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200 text-xs">
          {files.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <div className="font-medium text-slate-800">{f.name} <span className="text-slate-600">({Math.ceil(f.size / 1024)} KB)</span></div>
                <div className="truncate font-mono text-[10px] text-slate-500">SHA-256 {f.hash}</div>
                <div className="text-slate-500">Attached by {f.byName} · {fmtDateTime(f.at)}</div>
              </div>
              {!disabled && removable && (
                <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-600 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:outline-none" onClick={() => onChange(files.filter((x) => x.id !== f.id))} aria-label={`Remove ${f.name}`}><Trash2 size={15} aria-hidden="true" /></button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
