import { W, H, RISK, project, isSameTooltip } from '../riskMapUtils';

const RiskMapSvg = ({ enriched, farmPins, tooltip, onDistrictHover, onDistrictSelect, onPinHover, onPinSelect }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ maxHeight: '55vh' }}>
    {enriched.map(f => {
      const risk = RISK[f.risk];
      const isHov = isSameTooltip(tooltip, 'district', f.id);
      return (
        <path
          key={f.id}
          d={f.path}
          fill={risk.fill}
          fillOpacity={isHov ? 0.78 : 1}
          stroke="white"
          strokeWidth={isHov ? 2.2 : 1.2}
          strokeLinejoin="round"
          style={{ cursor: 'pointer', transition: 'fill-opacity 0.12s, stroke-width 0.12s' }}
          onMouseMove={e => onDistrictHover(f, e)}
          onClick={e => onDistrictSelect(f, e)}
        />
      );
    })}
    {farmPins.map(p => {
      const [x, y] = project(p.longitude, p.latitude);
      const isHov = isSameTooltip(tooltip, 'pin', p.farm_id);
      return (
        <circle
          key={p.farm_id}
          cx={x}
          cy={y}
          r={isHov ? 6.5 : 5}
          fill={p.ui_color_hex ?? '#0b1f1a'}
          stroke="white"
          strokeWidth={1.5}
          style={{ cursor: 'pointer', transition: 'r 0.12s' }}
          onMouseMove={e => onPinHover(p, e)}
          onClick={e => onPinSelect(p, e)}
        />
      );
    })}
  </svg>
);

export default RiskMapSvg;
