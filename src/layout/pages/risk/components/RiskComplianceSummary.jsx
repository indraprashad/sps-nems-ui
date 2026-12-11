import { COMPLIANCE_LEVEL_ORDER, COMPLIANCE_LEVEL_LABELS, COMPLIANCE_LEVEL_COLORS } from '../../assessment/assessmentConstants';

const RiskComplianceSummary = ({ compliancePercentage, complianceLevel, complianceLevels }) => (
  <div className="bg-white rounded-xl px-5 py-4 space-y-3">
    <div className="flex items-center justify-between">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Compliance Summary</p>
      <span
        className="text-xs font-semibold px-2.5 py-1 rounded-full"
        style={{ background: `${COMPLIANCE_LEVEL_COLORS[complianceLevel] ?? '#6b7280'}18`, color: COMPLIANCE_LEVEL_COLORS[complianceLevel] ?? '#6b7280' }}
      >
        {COMPLIANCE_LEVEL_LABELS[complianceLevel] ?? complianceLevel ?? '—'}
      </span>
    </div>
    <p className="text-2xl font-bold text-ink">{compliancePercentage ?? 0}%<span className="text-xs font-normal text-gray-400 ml-1.5">overall compliance</span></p>
    <div className="flex gap-1 h-2.5 rounded-full overflow-hidden bg-gray-100">
      {COMPLIANCE_LEVEL_ORDER.map(level => (
        <div key={level} style={{ width: `${complianceLevels?.[level]?.percentage ?? 0}%`, background: COMPLIANCE_LEVEL_COLORS[level] }} />
      ))}
    </div>
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {COMPLIANCE_LEVEL_ORDER.map(level => (
        <div key={level} className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COMPLIANCE_LEVEL_COLORS[level] }} />
          <span className="text-sm font-semibold text-ink">{complianceLevels?.[level]?.count ?? 0}</span>
          <span className="text-xs text-gray-400">{COMPLIANCE_LEVEL_LABELS[level]}</span>
        </div>
      ))}
    </div>
  </div>
);

export default RiskComplianceSummary;
