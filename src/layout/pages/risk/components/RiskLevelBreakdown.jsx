import { RISK } from '../riskMapUtils';

const TIERS = ['high', 'medium', 'low'];

const RiskLevelBreakdown = ({ riskLevels }) => {
  const total = TIERS.reduce((sum, t) => sum + (riskLevels?.[t]?.count ?? 0), 0);

  return (
    <div className="bg-white rounded-xl px-5 py-4 space-y-3">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Risk Level Breakdown</p>
      <div className="flex gap-1 h-2.5 rounded-full overflow-hidden bg-gray-100">
        {TIERS.map(tier => {
          const pct = riskLevels?.[tier]?.percentage ?? 0;
          return <div key={tier} style={{ width: `${pct}%`, background: RISK[tier].fill }} />;
        })}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {TIERS.map(tier => (
          <div key={tier} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: RISK[tier].fill }} />
            <span className="text-sm font-semibold text-ink">{riskLevels?.[tier]?.count ?? 0}</span>
            <span className="text-xs text-gray-400">{RISK[tier].label} · {riskLevels?.[tier]?.percentage ?? 0}%</span>
          </div>
        ))}
      </div>
      {total === 0 && <p className="text-xs text-gray-400">No assessed farms to categorize yet</p>}
    </div>
  );
};

export default RiskLevelBreakdown;
