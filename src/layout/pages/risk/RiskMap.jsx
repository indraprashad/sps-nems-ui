import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, AlertCircle } from 'lucide-react';
import geoData from '../../../common/bt.json';
import { getRiskMap } from '../../../services/reportServices';
import { useDzongkhags } from '../../../hooks/useDzongkhags';
import { Sel } from '../../../components/ui';
import RiskStatsCards from './components/RiskStatsCards';
import { RiskLegendCard, RiskLegendStrip } from './components/RiskLegend';
import RiskLevelBreakdown from './components/RiskLevelBreakdown';
import RiskComplianceSummary from './components/RiskComplianceSummary';
import RiskMapSvg from './components/RiskMapSvg';
import RiskMapTooltip from './components/RiskMapTooltip';
import {
  featureToPath, featureCentroid, districtRisk, normalizeDzongkhagName,
  isSameTooltip, buildTooltipPosition, FLIP_UP_IDS,
} from './riskMapUtils';

export default function RiskMap() {
  const [searchParams, setSearchParams] = useSearchParams();
  const farmType = searchParams.get('farm_type') ?? '';
  const dzongkhagId = searchParams.get('dzongkhag_id') ?? '';
  const dzongkhags = useDzongkhags();
  const [tooltip, setTooltip] = useState(null);
  const [pinned, setPinned] = useState(false);
  const [data, setData] = useState(null);
  const mapRef = useRef(null);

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
    const params = {};
    if (farmType) params.farm_type = farmType;
    if (dzongkhagId) params.dzongkhag_id = dzongkhagId;
    getRiskMap(params).then(res => { if (!ignore) setData(res.data); }).catch(() => { });
    return () => { ignore = true; };
  }, [farmType, dzongkhagId]);

  const districtsByName = useMemo(() => {
    const map = {};
    (data?.districts ?? []).forEach(d => {
      if (d.dzongkhag_name) map[normalizeDzongkhagName(d.dzongkhag_name)] = d;
    });
    return map;
  }, [data]);

  const features = useMemo(() =>
    geoData.features.map(f => ({
      id: f.properties.id,
      name: f.properties.name,
      path: featureToPath(f),
      centroid: featureCentroid(f),
      district: districtsByName[normalizeDzongkhagName(f.properties.name)] ?? null,
    }))
    , [districtsByName]);

  const enriched = useMemo(() =>
    features.map(f => ({ ...f, risk: districtRisk(f.district) }))
    , [features]);

  const farmPins = data?.pins ?? [];
  const pinsWithoutCoordinates = data?.pins_without_coordinates ?? 0;

  const totalFarms = data?.total_farms ?? 0;
  const assessedFarms = data?.assessed_farms ?? 0;
  const highRiskFarms = data?.high_risk_farms ?? 0;
  const highRiskDistricts = data?.high_risk_districts ?? 0;
  const averageScore = data?.average_score ?? 0;
  const scoreScale = data?.score_scale ?? '';
  const districtCount = data?.districts?.length ?? 0;
  const riskLevels = data?.risk_levels ?? null;
  const compliancePercentage = data?.compliance_percentage ?? 0;
  const complianceLevel = data?.compliance_level ?? null;
  const complianceLevels = data?.compliance_levels ?? null;

  const handleDistrictHover = (f, e) => {
    if (pinned) return;
    setTooltip({ kind: 'district', feature: f, ...buildTooltipPosition(e, FLIP_UP_IDS.has(f.id)) });
  };

  const handleDistrictSelect = (f, e) => {
    e.stopPropagation();
    if (pinned && isSameTooltip(tooltip, 'district', f.id)) {
      setPinned(false);
      setTooltip(null);
      return;
    }
    setPinned(true);
    setTooltip({ kind: 'district', feature: f, ...buildTooltipPosition(e, FLIP_UP_IDS.has(f.id)) });
  };

  const handlePinHover = (p, e) => {
    if (pinned) return;
    setTooltip({ kind: 'pin', pin: p, ...buildTooltipPosition(e, false) });
  };

  const handlePinSelect = (p, e) => {
    e.stopPropagation();
    if (pinned && isSameTooltip(tooltip, 'pin', p.farm_id)) {
      setPinned(false);
      setTooltip(null);
      return;
    }
    setPinned(true);
    setTooltip({ kind: 'pin', pin: p, ...buildTooltipPosition(e, false) });
  };

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1200px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-ink">Risk Map</h2>
            <p className="text-sm text-gray-400 mt-0.5">Bhutan dzongkhag biosecurity risk overview</p>
          </div>
          <Sel value={dzongkhagId} onChange={handleDzongkhagChange} className="w-full sm:w-56">
            <option value="">All Dzongkhags</option>
            {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Sel>
        </div>

        <RiskStatsCards
          totalFarms={totalFarms}
          assessedFarms={assessedFarms}
          highRiskFarms={highRiskFarms}
          highRiskDistricts={highRiskDistricts}
          averageScore={averageScore}
          scoreScale={scoreScale}
          districtCount={districtCount}
          isFiltered={!!dzongkhagId}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <RiskLevelBreakdown riskLevels={riskLevels} />
          <RiskComplianceSummary
            compliancePercentage={compliancePercentage}
            complianceLevel={complianceLevel}
            complianceLevels={complianceLevels}
          />
        </div>

        <RiskLegendCard />

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center px-5 py-4 border-b border-gray-100 gap-2">
            <Eye className="w-4 h-4 text-forest-2" />
            <h3 className="text-sm font-bold text-ink">Bhutan Dzongkhag Risk Map</h3>
          </div>

          <div
            ref={mapRef}
            className="relative p-4"
            onMouseLeave={() => !pinned && setTooltip(null)}
            onClick={() => { setPinned(false); setTooltip(null); }}
          >
            <RiskMapSvg
              enriched={enriched}
              farmPins={farmPins}
              tooltip={tooltip}
              onDistrictHover={handleDistrictHover}
              onDistrictSelect={handleDistrictSelect}
              onPinHover={handlePinHover}
              onPinSelect={handlePinSelect}
            />
            <RiskMapTooltip tooltip={tooltip} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50/60">
            <RiskLegendStrip />
            <span className="text-xs text-gray-400 hidden sm:inline">Hover any district or farm marker for details</span>
            <span className="text-xs text-gray-400 sm:hidden">Tap any district or farm marker for details</span>
          </div>
          {pinsWithoutCoordinates > 0 && (
            <div className="px-5 py-2 border-t border-gray-100 bg-gray-50/60">
              <p className="text-xs text-gray-400">{pinsWithoutCoordinates} farm{pinsWithoutCoordinates === 1 ? '' : 's'} without location data not shown on map</p>
            </div>
          )}
        </div>

        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl p-4 text-xs text-amber-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span><span className="font-semibold">Disclaimer:</span> Risk mapping of the Dzongkhag is based on the outcomes of the number of farms assessed.</span>
        </div>
      </motion.div>
    </div>
  );
}
