import { motion } from 'motion/react';
import { ShieldCheck, ShieldAlert, Shield, AlertTriangle, ClipboardCheck } from 'lucide-react';

const RiskStatsCards = ({ totalFarms, assessedFarms, highRiskFarms, highRiskDistricts, averageScore, scoreScale, districtCount, isFiltered }) => {
  const stats = [
    { label: 'Total Farms', sub: `Across ${districtCount} Dzongkhags`, value: totalFarms, icon: Shield, color: 'text-forest-2', bg: 'bg-forest-2/10' },
    { label: 'Assessed Farms', sub: `${totalFarms > 0 ? Math.round(assessedFarms / totalFarms * 100) : 0}% of total`, value: assessedFarms, icon: ClipboardCheck, color: 'text-sky-600', bg: 'bg-sky-50' },
    { label: 'High Risk Farms', sub: `${assessedFarms > 0 ? Math.round(highRiskFarms / assessedFarms * 100) : 0}% of assessed`, value: highRiskFarms, icon: ShieldAlert, color: 'text-orange-500', bg: 'bg-orange-50' },
    ...(isFiltered ? [] : [{ label: 'High-Risk Districts', sub: 'Require immediate attention', value: highRiskDistricts, icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50' }]),
    { label: 'Avg Score', sub: scoreScale || 'Of assessed farms', value: averageScore.toFixed(1), icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {stats.map((s, i) => {
        const Icon = s.icon;
        return (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="bg-white rounded-xl p-4 flex items-start gap-3"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.bg}`}>
              <Icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide leading-none mb-1">{s.label}</p>
              <p className="text-2xl font-bold text-ink leading-none">{s.value}</p>
              <p className={`text-xs mt-1 ${s.color}`}>{s.sub}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default RiskStatsCards;
