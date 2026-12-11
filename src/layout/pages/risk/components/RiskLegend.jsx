import { RISK } from '../riskMapUtils';

export const RiskLegendCard = () => (
  <div className="bg-white rounded-xl px-5 py-4">
    <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Risk Level Legend</p>
    <div className="flex flex-wrap gap-x-8 gap-y-2">
      {Object.entries(RISK).map(([key, r]) => (
        <div key={key} className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: r.fill }} />
          <span className="text-sm font-semibold text-ink">{r.label} Risk</span>
        </div>
      ))}
    </div>
  </div>
);

export const RiskLegendStrip = () => (
  <div className="flex flex-wrap gap-x-5 gap-y-1.5">
    {Object.entries(RISK).map(([key, r]) => (
      <div key={key} className="flex items-center gap-1.5">
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.fill }} />
        <span className="text-xs text-gray-500">{r.label}</span>
      </div>
    ))}
  </div>
);
