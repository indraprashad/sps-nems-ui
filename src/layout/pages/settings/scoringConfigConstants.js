export const BAND_META = {
  poor: { label: 'Poor', defaultColor: '#dc2626' },
  fair: { label: 'Fair', defaultColor: '#d97706' },
  good: { label: 'Good', defaultColor: '#0369a1' },
  excellent: { label: 'Excellent', defaultColor: '#1a6b58' },
};

export const BAND_ORDER = ['poor', 'fair', 'good', 'excellent'];

export const DEFAULT_BANDS = [
  { band: 'poor', min_score: 0, max_score: 25, ui_color_hex: '#dc2626' },
  { band: 'fair', min_score: 26, max_score: 50, ui_color_hex: '#d97706' },
  { band: 'good', min_score: 51, max_score: 75, ui_color_hex: '#0369a1' },
  { band: 'excellent', min_score: 76, max_score: 100, ui_color_hex: '#1a6b58' },
];
