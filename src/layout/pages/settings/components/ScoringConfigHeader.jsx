import { AnimatePresence, motion } from 'motion/react';
import { Save } from 'lucide-react';

const ScoringConfigHeader = ({ showSave, saving, loading, onSave }) => (
  <div className="bg-white rounded-xl p-5 flex flex-col sm:flex-row justify-between gap-4">
    <div>
      <h2 className="text-2xl font-bold text-ink">Scoring Configuration</h2>
      <p className="text-sm text-gray-400 mt-0.5">Manage assessment scoring rules</p>
    </div>
    <AnimatePresence>
      {showSave && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.15 }}
          className="flex items-start pt-1"
        >
          <button
            type="button"
            onClick={onSave}
            disabled={saving || loading}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-forest-2 rounded-lg hover:bg-forest-2/90 transition disabled:opacity-40"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

export default ScoringConfigHeader;
