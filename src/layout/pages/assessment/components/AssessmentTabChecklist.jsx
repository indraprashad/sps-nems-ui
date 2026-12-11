import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DOMAIN_LABELS, SCORE_LABELS, SCORE_COLORS } from '../assessmentConstants';
import EvidenceThumbnail from './EvidenceThumbnail';

const ChecklistDomain = ({ label, items, scoreLabels, scoreColors, evidenceByItem, open, onToggle }) => (
  <div className={`border rounded-xl overflow-hidden transition-colors ${open ? 'border-forest-2/40' : 'border-gray-200'}`}>
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-sm font-semibold text-ink truncate">{label}</span>
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 shrink-0">{items.length}</span>
      </div>
      <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </button>
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="border-t border-gray-100 px-4 py-3 space-y-2">
            {items.map(r => {
              const isNa = r.score === null;
              return (
                <div key={r.id} className={`px-3 py-2.5 rounded-lg ${r.is_nc ? 'bg-red-50 border border-red-100' : 'bg-gray-50'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-gray-500 shrink-0 mt-0.5">{r.checklist_item_id}</span>
                      <p className="text-sm text-ink leading-snug">{r.question_text}</p>
                    </div>
                    <div className="shrink-0 text-right ml-2">
                      {isNa ? (
                        <span className="text-xs font-bold text-gray-400">N/A</span>
                      ) : (
                        <>
                          <span className="text-xs font-bold" style={{ color: scoreColors[r.score] }}>
                            {scoreLabels[r.score] ?? r.score}
                          </span>
                          <span className="ml-1 text-xs text-gray-400">({r.score})</span>
                        </>
                      )}
                    </div>
                  </div>
                  {r.observation && (
                    <p className="mt-1.5 text-xs text-gray-500 italic">{r.observation}</p>
                  )}
                  {evidenceByItem?.[r.checklist_item_id]?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {evidenceByItem[r.checklist_item_id].map(e => (
                        <EvidenceThumbnail key={e.id} evidence={e} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const AssessmentTabChecklist = ({ responsesByDomain, evidenceByItem, openDomain, onToggleDomain, overallObservation }) => {
  const hasResponses = !!Object.keys(responsesByDomain).length;
  if (!hasResponses && !overallObservation) return (
    <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-400">No checklist responses recorded</div>
  );

  return (
    <div className="bg-white rounded-xl p-5 space-y-4">
      {overallObservation && (
        <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
          <p className="text-xs font-bold text-forest-2 uppercase tracking-widest mb-1.5">Overall Observation / Recommendation</p>
          <p className="text-sm text-ink whitespace-pre-wrap">{overallObservation}</p>
        </div>
      )}
      <div className="flex items-center border-b border-gray-100 pb-3">
        <p className="text-xs font-bold text-forest-2 uppercase tracking-widest">Checklist Responses</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        {[
          { key: 'left', entries: Object.entries(responsesByDomain).filter((_, i) => i % 2 === 0) },
          { key: 'right', entries: Object.entries(responsesByDomain).filter((_, i) => i % 2 !== 0) },
        ].map(col => (
          <div key={col.key} className="w-full sm:flex-1 space-y-3">
            {col.entries.map(([domain, items]) => (
              <ChecklistDomain
                key={domain}
                domain={domain}
                label={DOMAIN_LABELS[domain] ?? domain.replace(/_/g, ' ')}
                items={items}
                scoreLabels={SCORE_LABELS}
                scoreColors={SCORE_COLORS}
                evidenceByItem={evidenceByItem}
                open={openDomain === domain}
                onToggle={() => onToggleDomain(domain)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AssessmentTabChecklist;
