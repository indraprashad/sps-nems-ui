import { useState, useEffect, useMemo, useContext } from "react";
import { motion } from "motion/react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { StatsCard } from "./StatsCard";
import {
  MapPin, ChevronRight, Building2, ClipboardCheck, ShieldCheck, AlertTriangle,
  OctagonAlert, ShieldAlert, TriangleAlert, CircleAlert,
} from "lucide-react";
import { getDashboardSummary } from "../../../services/dashboardServices";
import { getRiskMap } from "../../../services/reportServices";
import { navItems } from "../../admin/sidebar/SideBarPages";
import { ROLE_ADMIN } from "../users/userConstants";
import { StateContext } from "../../../store";
import { COMPLIANCE_LEVEL_COLORS, COMPLIANCE_LEVEL_ORDER, COMPLIANCE_LEVEL_LABELS } from "../assessment/assessmentConstants";
import { useDzongkhags } from "../../../hooks/useDzongkhags";
import { Sel } from "../../../components/ui";

const COMPLIANCE_LEVEL_ICONS = {
  critically_low: OctagonAlert,
  very_low: ShieldAlert,
  low: TriangleAlert,
  moderate: CircleAlert,
  high: ShieldCheck,
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const farmType = searchParams.get('farm_type') ?? '';
  const dzongkhagId = searchParams.get('dzongkhag_id') ?? '';
  const dzongkhags = useDzongkhags();
  const { user } = useContext(StateContext);
  const [summary, setSummary] = useState(null);
  const [riskMap, setRiskMap] = useState(null);

  const shortcuts = useMemo(() =>
    navItems.filter(item =>
      item.id !== 'dashboard' &&
      (!item.adminOnly || user?.role === ROLE_ADMIN) &&
      (!item.allowedRoles || item.allowedRoles.includes(user?.role))
    )
    , [user?.role]);

  const handleDzongkhagChange = (value) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (value) next.set('dzongkhag_id', value);
      else next.delete('dzongkhag_id');
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    let ignore = false;
    const summaryParams = {};
    if (farmType) summaryParams.farm_type = farmType;
    if (dzongkhagId) summaryParams.dzongkhag_id = dzongkhagId;
    const riskMapParams = {};
    if (farmType) riskMapParams.farm_type = farmType;
    getDashboardSummary(summaryParams).then(res => { if (!ignore) setSummary(res.data); }).catch(() => { });
    getRiskMap(riskMapParams).then(res => { if (!ignore) setRiskMap(res.data); }).catch(() => { });
    return () => { ignore = true; };
  }, [farmType, dzongkhagId]);

  const statsData = useMemo(() => {
    const s = summary ?? {};
    const registeredFarms = s.registered_farms ?? 0;
    const assessedFarms = s.assessed_farms ?? 0;
    const compliantFarms = s.compliant_farms ?? 0;
    const farmsWithActiveNc = s.farms_with_active_nc ?? 0;
    return [
      { title: "REGISTERED FARM", value: registeredFarms.toLocaleString(), valueColor: "#0b1f1a", icon: Building2 },
      { title: "ASSESSED FARM", value: assessedFarms.toLocaleString(), valueColor: "#0b1f1a", icon: ClipboardCheck },
      { title: "COMPLIANT FARM", value: compliantFarms.toLocaleString(), valueColor: "#1a6b58", icon: ShieldCheck },
      { title: "NON-COMPLIANT FARM", value: farmsWithActiveNc.toLocaleString(), valueColor: "#c2410c", icon: AlertTriangle },
    ];
  }, [summary]);

  const complianceLevels = useMemo(() =>
    COMPLIANCE_LEVEL_ORDER.map(level => ({
      level,
      label: COMPLIANCE_LEVEL_LABELS[level],
      color: COMPLIANCE_LEVEL_COLORS[level],
      icon: COMPLIANCE_LEVEL_ICONS[level],
      count: summary?.compliance_levels?.[level]?.count ?? 0,
    }))
    , [summary]);

  const riskByDzongkhag = useMemo(() =>
    (riskMap?.districts ?? [])
      .slice()
      .sort((a, b) => b.total_farms - a.total_farms)
      .slice(0, 4)
      .map(d => ({
        dzongkhag: d.dzongkhag_name,
        low: d.low_risk_farms,
        medium: d.medium_risk_farms,
        high: d.high_risk_farms,
      }))
    , [riskMap]);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[1400px] mx-auto"
      >      <div className="mb-6 bg-white rounded-lg p-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[#8a8a8a] text-sm mb-1">Dashboard</p>
            <h2 className="text-ink text-2xl lg:text-3xl font-bold">
              Dashboard
            </h2>
          </div>
          <Sel value={dzongkhagId} onChange={handleDzongkhagChange} className="w-full sm:w-56">
            <option value="">All Dzongkhags</option>
            {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Sel>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6 mb-6">
          {statsData.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <StatsCard {...stat} />
            </motion.div>
          ))}
        </div>

        <div className="mb-6">
          <h3 className="text-ink text-lg lg:text-xl font-bold mb-3">Compliance by Level</h3>
          {!summary?.assessed_farms ? (
            <div className="bg-white rounded-lg p-4 lg:p-6 shadow-sm">
              <p className="text-sm text-gray-400 text-center py-4">No compliance data available</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-6">
              {complianceLevels.map(({ level, label, color, icon, count }, index) => (
                <motion.div
                  key={level}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <StatsCard
                    title={label}
                    value={count.toLocaleString()}
                    valueColor={color}
                    icon={icon}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg p-4 lg:p-6 shadow-sm mb-6">
          <h3 className="text-ink text-lg lg:text-xl font-bold mb-4">Quick Links</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {shortcuts.map(({ id, label, icon: Icon, path }) => (
              <button
                key={id}
                onClick={() => navigate(path)}
                className="flex items-center justify-between gap-2 p-3 rounded-lg border border-gray-100 hover:border-forest-2 hover:bg-sage/40 transition-colors text-left"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-forest-2 shrink-0" />
                  <span className="text-sm font-semibold text-ink truncate">{label}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <motion.div
          whileHover={{ scale: 1.01 }}
          className="bg-white rounded-lg p-4 lg:p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-ink text-lg lg:text-xl font-bold">Risk by Dzongkhag</h3>
            <button onClick={() => navigate('/risk-map')} className="text-forest-2 text-sm font-medium hover:underline">View Map →</button>
          </div>
          <div className="space-y-3">
            {riskByDzongkhag.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">No risk data available</p>
            )}
            {riskByDzongkhag.map((item) => {
              const total = item.low + item.medium + item.high;
              return (
                <div key={item.dzongkhag} className="border-b border-gray-100 pb-3 last:border-b-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-forest-2" />
                      <span className="text-ink font-bold">{item.dzongkhag}</span>
                    </div>
                    <span className="text-[#8a8a8a] text-sm">{total} farms</span>
                  </div>
                  <div className="flex gap-1 h-2">
                    <div className="bg-forest-2 rounded" style={{ width: `${total > 0 ? (item.low / total) * 100 : 0}%` }} title={`Low: ${item.low}`} />
                    <div className="bg-[#fbbf24] rounded" style={{ width: `${total > 0 ? (item.medium / total) * 100 : 0}%` }} title={`Medium: ${item.medium}`} />
                    <div className="bg-[#fb923c] rounded" style={{ width: `${total > 0 ? (item.high / total) * 100 : 0}%` }} title={`High: ${item.high}`} />
                  </div>
                  <div className="flex gap-3 mt-1.5 text-xs text-[#8a8a8a]">
                    <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-forest-2" />Low {item.low}</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-[#fbbf24]" />Med {item.medium}</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-[#fb923c]" />High {item.high}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
