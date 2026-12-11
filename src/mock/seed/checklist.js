// Biosecurity checklist v1.0, scored 0-3 per item (0-1 = non-compliance).
const GUIDE = (q) => [
    { score: 0, description: `Not in place: ${q}`, nc_action_required: 'Put the measure in place and show evidence at the follow-up.' },
    { score: 1, description: 'Partly in place, with major gaps.', nc_action_required: 'Close the gaps within 30 days.' },
    { score: 2, description: 'In place, with minor gaps.', nc_action_required: null },
    { score: 3, description: 'Fully in place and maintained.', nc_action_required: null },
];

const DOMAIN_ROWS = [
    ['farm_location', 'Farm Location & Layout', 'FL', [
        ['The farm is at a safe distance from other farms, markets and slaughter points.', 'all', false],
        ['The farm is fenced with a single controlled entry point.', 'all', true],
        ['Clean and dirty areas are clearly separated.', 'all', false],
    ]],
    ['access_control', 'Access Control', 'AC', [
        ['A visitor log is kept and up to date.', 'all', false],
        ['A footbath or disinfection point is used at every shed entrance.', 'all', true],
        ['Farm-dedicated clothing and boots are provided.', 'all', false],
        ['Vehicles are disinfected before entering the farm.', 'all', false],
    ]],
    ['animal_health', 'Animal Health Management', 'AH', [
        ['Animals are vaccinated according to the national schedule.', 'all', true],
        ['Sick animals are isolated in a separate pen.', 'all', true],
        ['New stock is quarantined before mixing.', 'all', false],
        ['Mortalities are reported to the livestock extension office.', 'all', false],
    ]],
    ['feed_water', 'Feed & Water', 'FW', [
        ['Feed is stored off the floor, dry and protected from pests.', 'all', false],
        ['Drinking water comes from a safe, tested source.', 'all', false],
        ['Swill feeding is avoided or the swill is heat-treated.', 'piggery', true],
        ['Wild birds cannot reach feed and water.', 'poultry', false],
    ]],
    ['waste_management', 'Waste & Carcass Disposal', 'WM', [
        ['Carcasses are disposed of by burial, burning or composting.', 'all', true],
        ['Manure is stored and handled away from sheds.', 'all', false],
        ['Rodent and pest control is in place.', 'all', false],
    ]],
    ['records', 'Records & Training', 'RT', [
        ['Treatment and medicine records are kept.', 'all', false],
        ['Production and mortality records are kept.', 'all', false],
        ['Workers have had biosecurity training in the last 12 months.', 'all', false],
    ]],
];

export const CHECKLIST_VERSION = '1.0';

export const buildDomains = () => DOMAIN_ROWS.map(([code, label, prefix], i) => ({
    code, display_label: label, item_id_prefix: prefix, sort_order: i + 1, is_active: true,
}));

export const buildChecklistItems = () => DOMAIN_ROWS.flatMap(([code, , prefix, items]) =>
    items.map(([question, applicable, critical], i) => ({
        item_id: `${prefix}-${String(i + 1).padStart(2, '0')}`,
        version: CHECKLIST_VERSION,
        domain: code,
        sequence_order: i + 1,
        question_text: question,
        helper_text: null,
        applicable_to: applicable,
        is_critical: critical,
        scoring_guide: GUIDE(question.toLowerCase().replace(/\.$/, '')),
        is_active: true,
    })));

export const DEFAULT_SCORING_CONFIG = [
    { band: 'poor', min_score: '0.00', max_score: '25.00', ui_color_hex: '#dc2626' },
    { band: 'fair', min_score: '26.00', max_score: '50.00', ui_color_hex: '#d97706' },
    { band: 'good', min_score: '51.00', max_score: '75.00', ui_color_hex: '#0369a1' },
    { band: 'excellent', min_score: '76.00', max_score: '100.00', ui_color_hex: '#1a6b58' },
].map(b => ({ ...b, effective_from: '2026-01-01T00:00:00Z', effective_to: null }));

// farm_type -> applicable_to value used by the checklist.
export const APPLICABLE_FOR_FARM = { pig_farm: 'piggery', poultry_farm: 'poultry' };
