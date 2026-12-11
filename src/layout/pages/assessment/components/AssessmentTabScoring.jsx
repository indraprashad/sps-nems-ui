import { useState, useEffect } from 'react';
import { Card, Chip } from './AssessmentDetailParts';
import { PERFORMANCE_BAND_COLORS, COMPLIANCE_LEVEL_COLORS, COMPLIANCE_LEVEL_ORDER, COMPLIANCE_LEVEL_LABELS, COMPLIANCE_LEVEL_RANGES, DOMAIN_LABELS } from '../assessmentConstants';
import { getScoringConfig } from '../../../../services/assessmentServices';
import { BAND_ORDER, BAND_META, DEFAULT_BANDS } from '../../settings/scoringConfigConstants';

const resolveBands = (data) =>
  BAND_ORDER.map(b => data.find(i => i.band === b) ?? DEFAULT_BANDS.find(d => d.band === b));

const AssessmentTabScoring = ({ assessment }) => {
  const domainScores = (assessment.scores ?? []).filter(s => s.domain);
  const [bands, setBands] = useState(DEFAULT_BANDS);

  useEffect(() => {
    let ignore = false;
    getScoringConfig()
      .then(res => {
        if (ignore || !(res.data ?? []).length) return;
        setBands(resolveBands(res.data));
      })
      .catch(() => { });
    return () => { ignore = true; };
  }, []);

  if (assessment.overall_score === null || assessment.overall_score === undefined) return (
    <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-400">No scoring data available</div>
  );

  return (
    <Card title="Scoring">
      <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-sage/60 border border-forest-2/10">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Overall Score</p>
          <p className="text-3xl font-extrabold text-ink">{Number(assessment.overall_score).toFixed(2)}</p>
        </div>
        {assessment.compliance_percentage !== null && assessment.compliance_percentage !== undefined && (
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Compliance Level</p>
            <p className="text-3xl font-extrabold" style={{ color: COMPLIANCE_LEVEL_COLORS[assessment.compliance_level] ?? '#111827' }}>
              {Number(assessment.compliance_percentage).toFixed(2)}%
            </p>
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
              <th className="text-left pb-2 font-semibold pr-4">Domain</th>
              <th className="text-left pb-2 font-semibold pr-4">Score</th>
              <th className="text-left pb-2 font-semibold pr-4">Performance</th>
              <th className="text-left pb-2 font-semibold pr-4">Compliance</th>
              <th className="text-left pb-2 font-semibold">Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {domainScores.map(s => (
              <tr key={s.domain}>
                <td className="py-2.5 pr-4 font-medium text-ink">{DOMAIN_LABELS[s.domain] ?? s.domain}</td>
                <td className="py-2.5 pr-4 font-bold text-ink">{Number(s.domain_score).toFixed(2)}</td>
                <td className="py-2.5 pr-4"><Chip value={s.performance_band} colorMap={PERFORMANCE_BAND_COLORS} /></td>
                <td className="py-2.5 pr-4 font-semibold" style={{ color: COMPLIANCE_LEVEL_COLORS[s.compliance_level] ?? '#111827' }}>
                  {s.compliance_percentage !== null && s.compliance_percentage !== undefined ? `${Number(s.compliance_percentage).toFixed(2)}%` : '—'}
                </td>
                <td className="py-2.5"><Chip value={s.compliance_level} colorMap={COMPLIANCE_LEVEL_COLORS} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 uppercase tracking-wide">Scoring Range</p>
        {bands.map(b => (
          <div key={b.band} className="flex items-center gap-1.5 text-xs">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: b.ui_color_hex || BAND_META[b.band]?.defaultColor }} />
            <span className="font-semibold text-ink">{BAND_META[b.band]?.label ?? b.band}</span>
            <span className="text-gray-400">{b.min_score}–{b.max_score}%</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 uppercase tracking-wide">Compliance Level Guide</p>
        {COMPLIANCE_LEVEL_ORDER.map(level => (
          <div key={level} className="flex items-center gap-1.5 text-xs">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COMPLIANCE_LEVEL_COLORS[level] }} />
            <span className="font-semibold text-ink">{COMPLIANCE_LEVEL_LABELS[level]}</span>
            <span className="text-gray-400">{COMPLIANCE_LEVEL_RANGES[level]}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default AssessmentTabScoring;
