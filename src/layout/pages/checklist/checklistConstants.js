// Mirrors the backend's ApplicableTo enum (app/common/enums.py in bfda-api) —
// deliberately distinct from FarmType's poultry_farm/pig_farm, which is what the
// GET /assessments/checklist farm_type filter uses instead.
export const APPLICABLE_TO_OPTIONS = [
  { value: 'all', label: 'All Farm Types' },
  { value: 'poultry', label: 'Poultry Only' },
  { value: 'piggery', label: 'Piggery Only' },
];

export const APPLICABLE_TO_LABEL = Object.fromEntries(
  APPLICABLE_TO_OPTIONS.map(o => [o.value, o.label])
);

// All four scoring bands (0-3) must always be supplied, in this fixed order.
export const SCORING_BANDS = [0, 1, 2, 3];

export const EMPTY_SCORING_GUIDE = SCORING_BANDS.map(score => ({
  score, description: '', nc_action_required: '',
}));
