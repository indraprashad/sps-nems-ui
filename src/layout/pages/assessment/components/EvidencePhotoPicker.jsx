import { useEffect, useRef } from 'react';
import { Camera, X } from 'lucide-react';
import { ALLOWED_EVIDENCE_MIME_TYPES, MAX_EVIDENCE_PHOTOS_PER_ITEM, MAX_EVIDENCE_FILE_MB } from '../assessmentConstants';
import EvidenceThumbnail from './EvidenceThumbnail';

const EvidencePhotoPicker = ({ photos = [], onChange, existingEvidence = [], onDeleteEvidence, onReplaceEvidence }) => {
  const inputRef = useRef(null);
  const urlCache = useRef(new Map());

  useEffect(() => () => {
    urlCache.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const urlFor = (file) => {
    if (!urlCache.current.has(file)) urlCache.current.set(file, URL.createObjectURL(file));
    return urlCache.current.get(file);
  };

  const room = MAX_EVIDENCE_PHOTOS_PER_ITEM - existingEvidence.length - photos.length;

  const handlePick = (e) => {
    const accepted = Array.from(e.target.files)
      .filter(f => ALLOWED_EVIDENCE_MIME_TYPES.includes(f.type) && f.size <= MAX_EVIDENCE_FILE_MB * 1024 * 1024)
      .slice(0, Math.max(room, 0));
    if (accepted.length > 0) onChange([...photos, ...accepted]);
    e.target.value = '';
  };

  const removeAt = (i) => {
    const file = photos[i];
    if (urlCache.current.has(file)) {
      URL.revokeObjectURL(urlCache.current.get(file));
      urlCache.current.delete(file);
    }
    onChange(photos.filter((_, idx) => idx !== i));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {existingEvidence.map(evidence => (
          <EvidenceThumbnail
            key={evidence.id}
            evidence={evidence}
            onDelete={onDeleteEvidence}
            onReplace={onReplaceEvidence}
          />
        ))}
        {photos.map((file, i) => (
          <div key={`${file.name}-${file.size}-${file.lastModified}`} className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-200 group">
            <img src={urlFor(file)} alt="Evidence" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              aria-label="Remove evidence photo"
              className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label="Add evidence photo"
            className="w-14 h-14 rounded-lg border border-dashed border-gray-300 flex items-center justify-center text-gray-400 hover:border-forest-2 hover:text-forest-2 transition-colors"
          >
            <Camera className="w-4 h-4" />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_EVIDENCE_MIME_TYPES.join(',')}
        multiple
        capture="environment"
        onChange={handlePick}
        className="hidden"
      />
      {(existingEvidence.length + photos.length) > 0 && (
        <p className="text-xs text-gray-400">{existingEvidence.length + photos.length}/{MAX_EVIDENCE_PHOTOS_PER_ITEM} photo(s) attached</p>
      )}
    </div>
  );
};

export default EvidencePhotoPicker;
