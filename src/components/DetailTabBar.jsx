import { motion } from 'motion/react';

export const DetailTabBar = ({ tabs, activeTab, onTabChange, dangerKey }) => (
  <div className="hidden sm:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="flex gap-1 p-2 bg-gray-50/80 overflow-x-auto">
      {tabs.map(tab => {
        const Icon = tab.icon;
        const active = activeTab === tab.key;
        const isDanger = tab.key === dangerKey;
        let variantClass;
        if (active && isDanger) variantClass = 'bg-white text-red-500 shadow-sm border border-red-100';
        else if (active) variantClass = 'bg-white text-forest-2 shadow-sm border border-gray-100';
        else if (isDanger) variantClass = 'text-red-400 hover:text-red-500 hover:bg-white/60';
        else variantClass = 'text-gray-400 hover:text-gray-600 hover:bg-white/60';
        return (
          <motion.button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            whileTap={{ scale: 0.97 }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${variantClass}`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            {tab.label}
          </motion.button>
        );
      })}
    </div>
  </div>
);

export const DetailMobileTabBar = ({ tabs, activeTab, onTabChange, dangerKey }) => (
  <div
    className="sm:hidden fixed bottom-0 left-0 right-0 z-40 flex bg-white border-t border-gray-200 shadow-lg"
    style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
  >
    {tabs.map(tab => {
      const Icon = tab.icon;
      const active = activeTab === tab.key;
      const isDanger = tab.key === dangerKey;
      let variantClass;
      if (active && isDanger) variantClass = 'text-red-500';
      else if (active) variantClass = 'text-forest-2';
      else if (isDanger) variantClass = 'text-red-400';
      else variantClass = 'text-gray-400';
      return (
        <button
          key={tab.key}
          type="button"
          onClick={() => onTabChange(tab.key)}
          className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition-colors ${variantClass}`}
        >
          {Icon && <Icon className="w-5 h-5 shrink-0" />}
          <span className="truncate max-w-[64px]">{tab.shortLabel}</span>
        </button>
      );
    })}
  </div>
);
