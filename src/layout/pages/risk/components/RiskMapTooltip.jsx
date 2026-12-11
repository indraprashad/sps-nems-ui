import { motion, AnimatePresence } from 'motion/react';
import { MapPin } from 'lucide-react';
import { RISK } from '../riskMapUtils';

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-gray-400">{label}</span>
    {children}
  </div>
);

const DistrictTooltip = ({ feature }) => (
  <>
    <div className="flex items-center gap-1.5 mb-3">
      <MapPin className="w-3.5 h-3.5 text-forest-2 shrink-0" />
      <span className="text-sm font-bold text-ink">{feature.name}</span>
    </div>
    {feature.district ? (
      <div className="space-y-2">
        <Row label="Risk Level">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${RISK[feature.risk].badge}`}>
            {RISK[feature.risk].label}
          </span>
        </Row>
        <Row label="Avg Score"><span className="text-xs font-bold text-ink">{feature.district.average_score?.toFixed(1) ?? '—'}</span></Row>
        <Row label="Total Farms"><span className="text-xs font-bold text-ink">{feature.district.total_farms}</span></Row>
        <Row label="Assessed"><span className="text-xs font-bold text-ink">{feature.district.assessed_farms}</span></Row>
        <Row label="High Risk"><span className="text-xs font-bold text-red-500">{feature.district.high_risk_farms}</span></Row>
      </div>
    ) : (
      <p className="text-xs text-gray-400">No data available</p>
    )}
  </>
);

const PinTooltip = ({ pin }) => (
  <>
    <div className="flex items-center gap-1.5 mb-3">
      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: pin.ui_color_hex }} />
      <span className="text-sm font-bold text-ink truncate">{pin.farm_label}</span>
    </div>
    <div className="space-y-2">
      <Row label="Risk">
        <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: pin.ui_color_hex }}>
          {pin.risk_category}
        </span>
      </Row>
      <Row label="Performance"><span className="text-xs font-bold text-ink capitalize">{pin.performance_band}</span></Row>
      <Row label="Application No"><span className="text-xs font-bold text-ink">{pin.application_no}</span></Row>
      <Row label="Owner"><span className="text-xs font-bold text-ink truncate max-w-[110px]">{pin.owner_name}</span></Row>
      <Row label="Dzongkhag"><span className="text-xs font-bold text-ink">{pin.dzongkhag_name}</span></Row>
    </div>
  </>
);

const RiskMapTooltip = ({ tooltip }) => (
  <AnimatePresence>
    {tooltip && (
      <motion.div
        key={tooltip.kind === 'district' ? tooltip.feature.id : tooltip.pin.farm_id}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.12 }}
        className="pointer-events-none fixed bg-white rounded-2xl shadow-xl border border-gray-100 p-4 w-52 z-50"
        style={{ left: tooltip.left, top: tooltip.top }}
      >
        {tooltip.kind === 'district' ? <DistrictTooltip feature={tooltip.feature} /> : <PinTooltip pin={tooltip.pin} />}
      </motion.div>
    )}
  </AnimatePresence>
);

export default RiskMapTooltip;
