export const FLIP_UP_IDS = new Set(['BT14', 'BT12', 'BT22', 'BT21', 'BT31', 'BT34', 'BT43', 'BT45']);
export const BOUNDS = { minLon: 88.7456, maxLon: 92.1251, minLat: 26.7020, maxLat: 28.2470 };
export const W = 900, H = 410;
export const TOOLTIP_W = 208;
export const TOOLTIP_H = 215;
export const EDGE_MARGIN = 12;

export const RISK = {
  high: { label: 'High', fill: '#DC2626', badge: 'bg-red-100 text-red-700' },
  medium: { label: 'Medium', fill: '#EAB308', badge: 'bg-yellow-100 text-yellow-700' },
  low: { label: 'Low', fill: '#1A6B58', badge: 'bg-emerald-100 text-emerald-700' },
  none: { label: 'No Data', fill: '#D1D5DB', badge: 'bg-gray-100 text-gray-500' },
};

export const project = (lon, lat) => [
  ((lon - BOUNDS.minLon) / (BOUNDS.maxLon - BOUNDS.minLon)) * W,
  (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * H,
];

export const featureToPath = ({ geometry: { type, coordinates } }) => {
  const rings = type === 'Polygon' ? coordinates : coordinates.flat(1);
  return rings.map(ring =>
    ring.map(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join('') + 'Z'
  ).join(' ');
};

export const featureCentroid = ({ geometry: { type, coordinates } }) => {
  const pts = (type === 'Polygon' ? coordinates.flat(1) : coordinates.flat(2));
  let sumX = 0, sumY = 0;
  pts.forEach(([lon, lat]) => {
    const [x, y] = project(lon, lat);
    sumX += x; sumY += y;
  });
  return [sumX / pts.length, sumY / pts.length];
};

export const districtRisk = (d) => {
  if (!d || !d.assessed_farms) return 'none';
  return d.risk_level ?? (d.is_high_risk_district ? 'high' : 'low');
};

const NAME_ALIASES = {
  'chhukha': 'chukha',
  'monggar': 'mongar',
  'pema gatshel': 'pemagatshel',
  'samdrup jongkhar': 'samdrupjongkhar',
  'trashi yangtse': 'trashiyangtse',
};

export const normalizeDzongkhagName = (name) => {
  const key = name.trim().toLowerCase();
  return (NAME_ALIASES[key] ?? key).replace(/\s+/g, '');
};

export const isSameTooltip = (t, kind, id) =>
  t?.kind === kind && (kind === 'district' ? t.feature.id === id : t.pin.farm_id === id);

export const buildTooltipPosition = (e, forceUp) => {
  const preferLeft = e.clientX > window.innerWidth - TOOLTIP_W - 46;
  const rawLeft = preferLeft ? e.clientX - TOOLTIP_W - 16 : e.clientX + 16;
  const left = Math.min(Math.max(rawLeft, EDGE_MARGIN), window.innerWidth - TOOLTIP_W - EDGE_MARGIN);

  const preferUp = forceUp || e.clientY > window.innerHeight - TOOLTIP_H - 25;
  const rawTop = preferUp ? e.clientY - TOOLTIP_H : e.clientY + 16;
  const top = Math.min(Math.max(rawTop, EDGE_MARGIN), window.innerHeight - EDGE_MARGIN);

  return { left, top };
};
