import { useState } from 'react';
import { Sk } from './ui';
import { SCORE_OPTIONS as FALLBACK_SCORE_OPTIONS } from '../assessmentConstants';
import DomainAccordion from './DomainAccordion';

// Fixed-length placeholder rows for the loading skeleton — keyed by literal
// identifiers (not array index) since these rows never reorder or change.
const SKELETON_ROW_KEYS = ['sk-row-1', 'sk-row-2', 'sk-row-3', 'sk-row-4'];

const ChecklistStep = ({ domains, responses, onChange, loading, scoreOptions = FALLBACK_SCORE_OPTIONS, isFollowUp, overallObservation, onOverallObservationChange, photos, onPhotosChange, existingEvidence, onDeleteEvidence, onReplaceEvidence }) => {
  const [openIndex, setOpenIndex] = useState(null);
  const handleToggle = (i) => setOpenIndex(prev => prev === i ? null : i);
  const handleDone = (i) => { if (i + 1 < domains.length) setOpenIndex(i + 1); };

  const setResponse = (itemId, field, val) =>
    onChange(prev => {
      const item = prev[itemId] ?? {};
      if (field === 'is_na' && val) return { ...prev, [itemId]: { ...item, is_na: true, score: '' } };
      if (field === 'is_na' && !val) {
        const rest = { ...item };
        delete rest.is_na;
        delete rest.observation;
        return { ...prev, [itemId]: rest };
      }
      return { ...prev, [itemId]: { ...item, [field]: val } };
    });

  const setItemPhotos = (itemId, files) =>
    onPhotosChange?.(prev => ({ ...prev, [itemId]: files }));

  const deleteItemEvidence = (itemId, evidence) => onDeleteEvidence?.(itemId, evidence);
  const replaceItemEvidence = (itemId, evidence, file) => onReplaceEvidence?.(itemId, evidence, file);

  if (loading) return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="flex-1 space-y-3">{SKELETON_ROW_KEYS.map(key => <Sk key={key} className="h-14 rounded-xl" />)}</div>
      <div className="flex-1 space-y-3">{SKELETON_ROW_KEYS.map(key => <Sk key={key} className="h-14 rounded-xl" />)}</div>
    </div>
  );

  if (domains.length === 0) return (
    <p className="text-center py-14 text-gray-400 text-sm">No checklist items loaded</p>
  );

  const totalItems = domains.reduce((s, d) => s + d.items.length, 0);
  const answeredItems = Object.values(responses).filter(r => r?.is_na ? !!r?.observation?.trim() : (r?.score !== undefined && r?.score !== '')).length;

  const isDomainDone = (d) => d.items.length > 0 && d.items.every(item => {
    const r = responses[item.item_id];
    return r?.is_na ? !!r?.observation?.trim() : (r?.score !== undefined && r?.score !== '');
  });
  const domainsDone = domains.map(isDomainDone);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400 font-medium">{answeredItems} of {totalItems} answered</p>
        {answeredItems === totalItems && totalItems > 0 && (
          <span className="text-xs font-semibold text-forest-2 bg-forest-2/10 px-2.5 py-1 rounded-full">All complete</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
        {domains.map((domain, i) => {
          const locked = i > 0 && !domainsDone[i - 1];
          return (
            <DomainAccordion
              key={domain.domain}
              index={i}
              domain={domain}
              responses={responses}
              onResponse={setResponse}
              open={openIndex === i && !locked}
              onToggle={() => !locked && handleToggle(i)}
              onDone={() => handleDone(i)}
              hasNext={i + 1 < domains.length}
              scoreOptions={scoreOptions}
              isFollowUp={isFollowUp}
              locked={locked}
              photos={photos}
              onPhotosChange={onPhotosChange ? setItemPhotos : undefined}
              existingEvidence={existingEvidence}
              onDeleteEvidence={onDeleteEvidence ? deleteItemEvidence : undefined}
              onReplaceEvidence={onReplaceEvidence ? replaceItemEvidence : undefined}
            />
          );
        })}
      </div>

      {answeredItems === totalItems && totalItems > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
          <label htmlFor="overall-observation" className="block text-sm font-bold text-ink">Observation / Recommendation</label>
          <textarea
            id="overall-observation"
            rows={4}
            placeholder="Enter overall observations and recommendations for this assessment..."
            value={overallObservation ?? ''}
            onChange={e => onOverallObservationChange?.(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition resize-y"
          />
        </div>
      )}
    </div>
  );
};

export default ChecklistStep;
