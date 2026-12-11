import { AnimatePresence, motion } from 'motion/react';
import { Info } from 'lucide-react';

const ScoringConfigTabs = ({ tabs, activeTab, onTabChange }) => (
  <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
    <div className="hidden sm:flex gap-1 p-2 bg-gray-50/80">
      {tabs.map(tab => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${active
                ? 'bg-white text-forest-2 shadow-sm border border-gray-100'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/60'
              }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {tab.label}
          </button>
        );
      })}
    </div>

    <AnimatePresence mode="wait" initial={false}>
      {tabs.filter(t => t.id === activeTab).map(tab => (
        <motion.div
          key={tab.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
          className="flex items-start gap-3 border-t border-b border-blue-100 bg-blue-50/60 px-4 py-3"
        >
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">{tab.hint}</p>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

export default ScoringConfigTabs;
