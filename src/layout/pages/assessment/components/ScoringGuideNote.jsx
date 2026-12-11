import { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SCORE_OPTIONS as FALLBACK_SCORE_OPTIONS } from '../assessmentConstants';

const ScoringGuideNote = ({ scoringGuide, scoreOptions = FALLBACK_SCORE_OPTIONS }) => {
  const [open, setOpen] = useState(false);
  if (!scoringGuide?.length) return null;
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(p => !p)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="flex items-center gap-1.5 text-xs font-bold text-gray-600 uppercase tracking-wide">
          <Info className="w-3.5 h-3.5" />
          Note for Assessor
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="divide-y divide-gray-100">
              {scoringGuide.map(({ score, description }) => {
                const opt = scoreOptions.find(o => o.value === score) ?? scoreOptions[0];
                return (
                  <div key={score} className="flex gap-3 px-3 py-2.5">
                    <span className="shrink-0 text-xs font-bold w-20 pt-0.5" style={{ color: opt?.color }}>{opt?.label}</span>
                    <span className="text-xs text-gray-600 leading-relaxed">: {description}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ScoringGuideNote;
