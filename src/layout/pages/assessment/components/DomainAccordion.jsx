import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Sel } from './ui';
import { NC_THRESHOLD, DOMAIN_LABELS } from '../assessmentConstants';
import ScoringGuideNote from './ScoringGuideNote';
import EvidencePhotoPicker from './EvidencePhotoPicker';

const getContainerBorderClass = (locked, allDone) => {
  if (locked) return 'border-gray-200 opacity-60';
  if (allDone) return 'border-forest-2/40';
  return 'border-gray-200';
};

const getCountBadgeClass = (allDone, answered) => {
  if (allDone) return 'bg-forest-2/10 text-forest-2';
  if (answered > 0) return 'bg-amber-50 text-amber-600';
  return 'bg-gray-100 text-gray-400';
};

const getItemRowClass = (stillNc, willResolve, answered) => {
  if (stillNc) return 'border-red-200 bg-red-50/30';
  if (willResolve) return 'border-forest-2/30 bg-forest-2/5';
  if (!answered) return 'border-amber-200 bg-amber-50/40';
  return 'border-gray-100';
};

const ChecklistItemRow = ({
  item, response, onResponse, scoreOptions, isFollowUp,
  photos, onPhotosChange, existingEvidence, onDeleteEvidence, onReplaceEvidence,
}) => {
  const score = response?.score;
  const hasScore = score !== undefined && score !== '';
  const isNa = !!response?.is_na;
  const answered = isNa ? !!response?.observation?.trim() : hasScore;
  const willResolve = isFollowUp && hasScore && Number(score) > NC_THRESHOLD;
  const stillNc = isFollowUp && hasScore && Number(score) <= NC_THRESHOLD;

  return (
    <div className={`border rounded-xl p-4 space-y-3 ${getItemRowClass(stillNc, willResolve, answered)}`}>
      <div className="flex items-start gap-2">
        <p className="text-sm font-semibold text-ink flex-1">{item.question_text}</p>
        {item.is_critical && (
          <span className="text-xs bg-red-50 text-red-500 px-2 py-0.5 rounded-full font-medium shrink-0">Critical</span>
        )}
        {!answered && (
          <span className="text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full font-medium shrink-0">Required</span>
        )}
      </div>
      {item.helper_text && <p className="text-xs text-gray-400">{item.helper_text}</p>}
      {item.scoring_guide?.length > 0 && <ScoringGuideNote scoringGuide={item.scoring_guide} scoreOptions={scoreOptions} />}
      <div className="flex items-center gap-2">
        <Sel
          value={response?.is_na ? '' : (response?.score ?? '')}
          onChange={val => onResponse(item.item_id, 'score', val)}
          className="w-full sm:w-52"
          disabled={!!response?.is_na}
        >
          <option value="">Select score</option>
          {scoreOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Sel>
        <button
          type="button"
          onClick={() => onResponse(item.item_id, 'is_na', !response?.is_na)}
          className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${response?.is_na
              ? 'bg-gray-700 text-white border-gray-700'
              : 'bg-white text-gray-500 border-gray-300 hover:border-gray-500'
            }`}
        >
          N/A
        </button>
      </div>
      {response?.is_na && (
        <textarea
          rows={2}
          placeholder="Reason for N/A (required)"
          value={response?.observation ?? ''}
          onChange={e => onResponse(item.item_id, 'observation', e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-ink bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400/30 focus:border-gray-400 transition resize-y min-h-[60px]"
        />
      )}
      {onPhotosChange && (
        <EvidencePhotoPicker
          photos={photos?.[item.item_id] ?? []}
          onChange={files => onPhotosChange(item.item_id, files)}
          existingEvidence={existingEvidence?.[item.item_id] ?? []}
          onDeleteEvidence={onDeleteEvidence ? evidence => onDeleteEvidence(item.item_id, evidence) : undefined}
          onReplaceEvidence={onReplaceEvidence ? (evidence, file) => onReplaceEvidence(item.item_id, evidence, file) : undefined}
        />
      )}
      {isFollowUp && hasScore && !response?.is_na && (
        <p className={`text-xs font-semibold ${willResolve ? 'text-forest-2' : 'text-red-500'}`}>
          {willResolve
            ? '✓ This NC will be closed upon submission'
            : '✗ Remains non-compliant — follow-up cycle continues'}
        </p>
      )}
    </div>
  );
};

const DomainAccordion = ({ index, domain, responses, onResponse, open, onToggle, onDone, hasNext, scoreOptions, isFollowUp, locked, photos, onPhotosChange, existingEvidence, onDeleteEvidence, onReplaceEvidence }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (open) containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [open]);

  const answered = domain.items.filter(item => {
    const r = responses[item.item_id];
    return r?.is_na ? !!r?.observation?.trim() : (r?.score !== undefined && r?.score !== '');
  }).length;
  const total = domain.items.length;
  const allDone = answered === total && total > 0;

  return (
    <div ref={containerRef} className={`scroll-mt-20 lg:scroll-mt-4 border rounded-xl overflow-hidden transition-colors ${getContainerBorderClass(locked, allDone)}`}>
      <button
        onClick={onToggle}
        disabled={locked}
        title={locked ? 'Complete the preceding domain first' : undefined}
        className={`w-full flex items-center justify-between px-4 py-3.5 text-left transition-colors ${locked ? 'cursor-not-allowed' : 'hover:bg-gray-50'}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={`text-sm font-semibold truncate ${locked ? 'text-gray-400' : 'text-ink'}`}>
            {index + 1}. {domain.domain_label ?? DOMAIN_LABELS[domain.domain] ?? domain.domain.replace(/_/g, ' ')}
          </span>
          {total > 0 && (
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${getCountBadgeClass(allDone, answered)}`}>
              {answered}/{total}
            </span>
          )}
        </div>
        {locked ? (
          <Lock className="w-4 h-4 text-gray-400 shrink-0" />
        ) : (
          <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && !locked && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-100 px-4 py-3 space-y-3">
              {domain.items.map(item => (
                <ChecklistItemRow
                  key={item.item_id}
                  item={item}
                  response={responses[item.item_id]}
                  onResponse={onResponse}
                  scoreOptions={scoreOptions}
                  isFollowUp={isFollowUp}
                  photos={photos}
                  onPhotosChange={onPhotosChange}
                  existingEvidence={existingEvidence}
                  onDeleteEvidence={onDeleteEvidence}
                  onReplaceEvidence={onReplaceEvidence}
                />
              ))}
              {allDone && hasNext && (
                <div className="flex justify-end pt-1">
                  <button
                    onClick={onDone}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest-2 text-white text-sm font-semibold hover:bg-forest-2/90 transition-colors"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DomainAccordion;
