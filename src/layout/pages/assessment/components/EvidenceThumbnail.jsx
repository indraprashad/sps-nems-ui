import { useEffect, useRef, useState } from 'react';
import { ImageOff, X, RefreshCw } from 'lucide-react';
import { Modal } from './ui';
import { getEvidenceFile } from '../../../../services/assessmentServices';
import { ALLOWED_EVIDENCE_MIME_TYPES } from '../assessmentConstants';

const EvidenceThumbnail = ({ evidence, onDelete, onReplace }) => {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const replaceInputRef = useRef(null);

  useEffect(() => {
    let objectUrl;
    let ignore = false;
    getEvidenceFile(evidence.url)
      .then(res => {
        if (ignore) return;
        objectUrl = URL.createObjectURL(res.data);
        setUrl(objectUrl);
      })
      .catch(() => { if (!ignore) setFailed(true); });
    return () => {
      ignore = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [evidence.id, evidence.url]);

  const handleDelete = async () => {
    setBusy(true);
    try { await onDelete(evidence); } finally { setBusy(false); }
  };

  const handleReplacePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { await onReplace(evidence, file); } finally { setBusy(false); }
  };

  if (failed) return (
    <div className="w-14 h-14 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center text-gray-300 shrink-0">
      <ImageOff className="w-4 h-4" />
    </div>
  );

  return (
    <>
      <div className={`relative w-14 h-14 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 shrink-0 group ${busy ? 'opacity-50' : ''}`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={!url}
          aria-label="View evidence photo"
          className="w-full h-full"
        >
          {url ? <img src={url} alt="Evidence" className="w-full h-full object-cover" /> : <div className="w-full h-full animate-pulse bg-gray-100" />}
        </button>
        {(onDelete || onReplace) && (
          <div className="absolute top-0.5 right-0.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {onReplace && (
              <button
                type="button"
                onClick={() => replaceInputRef.current?.click()}
                disabled={busy}
                aria-label="Replace evidence photo"
                className="bg-black/60 text-white rounded-full p-0.5"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                aria-label="Delete evidence photo"
                className="bg-black/60 text-white rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
        {onReplace && (
          <input
            ref={replaceInputRef}
            type="file"
            accept={ALLOWED_EVIDENCE_MIME_TYPES.join(',')}
            capture="environment"
            onChange={handleReplacePick}
            className="hidden"
          />
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Evidence Photo" size="lg">
        {url && <img src={url} alt="Evidence" className="w-full h-auto rounded-lg" />}
      </Modal>
    </>
  );
};

export default EvidenceThumbnail;
