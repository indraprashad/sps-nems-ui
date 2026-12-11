const ScoringConfigMobileTabs = ({ tabs, activeTab, onTabChange }) => (
  <div
    className="sm:hidden fixed bottom-0 left-0 right-0 z-40 flex bg-white border-t border-gray-200 shadow-lg"
    style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
  >
    {tabs.map(tab => {
      const Icon = tab.icon;
      const active = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold transition-colors ${active ? 'text-forest-2' : 'text-gray-400'
            }`}
        >
          <Icon className="w-5 h-5 shrink-0" />
          {tab.label}
        </button>
      );
    })}
  </div>
);

export default ScoringConfigMobileTabs;
