import { route } from '../router';
import { db } from '../db';
import { DZONGKHAGS } from '../seed/geo';
import { farmOut } from '../lib/serialize';
import { complianceLevelFor } from '../lib/scoring';

const LEVELS = ['critically_low', 'very_low', 'low', 'moderate', 'high'];
const LEVEL_COLOR = { critically_low: '#dc2626', very_low: '#ea580c', low: '#ca8a04', moderate: '#0369a1', high: '#1a6b58' };
const RISK_COLOR = { high: '#DC2626', medium: '#EAB308', low: '#1A6B58' };

const breakdown = (values, keys) => {
    const total = values.length || 1;
    return Object.fromEntries(keys.map(k => {
        const count = values.filter(v => v === k).length;
        return [k, { count, percentage: Number(((count / total) * 100).toFixed(1)) }];
    }));
};
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const round = (n) => (n === null ? null : Number(n.toFixed(1)));

// Filtered farms paired with their latest submitted assessment.
const farmsWithLatest = (q) => db.farms
    .filter(f => (!q.farm_type || f.farm_type === q.farm_type) && (!q.dzongkhag_id || f.dzongkhag_id === q.dzongkhag_id))
    .map(f => ({ farm: f, latest: db.assessments.find(a => a.farm_id === f.id && a.sync_status === 'synced' && a.result) }));

const activeNcsFor = (farmIds) => db.ncs.filter(nc => {
    const a = db.assessments.find(x => x.id === nc.assessment_id);
    return nc.status === 'active' && a && farmIds.has(a.farm_id);
});

route('GET', '/dashboard/summary', ({ query }) => {
    const rows = farmsWithLatest(query);
    const assessed = rows.filter(r => r.latest);
    const ncs = activeNcsFor(new Set(rows.map(r => r.farm.id)));
    const pct = mean(assessed.map(r => Number(r.latest.result.compliance_percentage)));
    const yearStatus = rows.map(r => farmOut(db, r.farm).assessment_year_status);
    return {
        registered_farms: rows.filter(r => r.farm.profile.registration_status === 'registered').length,
        assessed_farms: assessed.length,
        compliant_farms: assessed.filter(r => r.latest.result.compliance_status === 'compliant').length,
        active_ncs: ncs.length,
        farms_with_active_nc: new Set(ncs.map(nc => db.assessments.find(a => a.id === nc.assessment_id)?.farm_id)).size,
        compliance_percentage: round(pct),
        compliance_level: pct === null ? null : complianceLevelFor(pct),
        compliance_levels: breakdown(assessed.map(r => r.latest.result.compliance_level), LEVELS),
        assessment_year_status_counts: Object.fromEntries(['not_assessed', 'routine', 'assessed']
            .map(k => [k, yearStatus.filter(s => s === k).length])),
    };
});

const districtSummary = (d, rows) => {
    const mine = rows.filter(r => r.farm.dzongkhag_id === d.id);
    const assessed = mine.filter(r => r.latest);
    const risk = (k) => assessed.filter(r => r.latest.result.risk_category === k).length;
    const high = risk('high');
    const ratio = assessed.length ? high / assessed.length : null;
    const level = ratio === null ? null : ratio >= 0.3 ? 'high' : ratio >= 0.15 ? 'medium' : 'low';
    const pct = mean(assessed.map(r => Number(r.latest.result.compliance_percentage)));
    const cLevel = pct === null ? null : complianceLevelFor(pct);
    const low = assessed.filter(r => ['low', 'very_low', 'critically_low'].includes(r.latest.result.compliance_level)).length;
    return {
        dzongkhag_id: d.id, dzongkhag_name: d.name, total_farms: mine.length, assessed_farms: assessed.length,
        high_risk_farms: high, medium_risk_farms: risk('medium'), low_risk_farms: risk('low'),
        average_score: round(mean(assessed.map(r => Number(r.latest.result.overall_score)))),
        low_compliance_farms: low, low_compliance_share: assessed.length ? round((low / assessed.length) * 100) : null,
        compliance_level_counts: Object.fromEntries(LEVELS.map(k => [k, assessed.filter(r => r.latest.result.compliance_level === k).length])),
        risk_level: level, risk_color_hex: level ? RISK_COLOR[level] : null,
        high_risk_ratio: ratio === null ? null : Number(ratio.toFixed(2)),
        is_high_risk_district: level === 'high',
        compliance_percentage: round(pct), compliance_level: cLevel, compliance_color_hex: cLevel ? LEVEL_COLOR[cLevel] : null,
    };
};

route('GET', '/reports/risk-map', ({ query }) => {
    const rows = farmsWithLatest(query);
    const assessed = rows.filter(r => r.latest);
    const districts = DZONGKHAGS.filter(d => !query.dzongkhag_id || d.id === query.dzongkhag_id).map(d => districtSummary(d, rows));
    const pins = assessed.filter(r => r.farm.latitude && r.farm.longitude).map(({ farm, latest }) => ({
        farm_id: farm.id, farm_label: `${farm.profile.owner_name} (${farm.farm_specification})`,
        application_no: farm.application_no, owner_name: farm.profile.owner_name,
        dzongkhag_id: farm.dzongkhag_id, dzongkhag_name: farm.location.dzongkhag,
        latitude: Number(farm.latitude), longitude: Number(farm.longitude),
        risk_category: latest.result.risk_category, performance_band: latest.result.performance_band,
        ui_color_hex: RISK_COLOR[latest.result.risk_category],
        compliance_percentage: Number(latest.result.compliance_percentage),
        compliance_level: latest.result.compliance_level, compliance_color_hex: LEVEL_COLOR[latest.result.compliance_level],
    }));
    const pct = mean(assessed.map(r => Number(r.latest.result.compliance_percentage)));
    return {
        total_farms: rows.length, assessed_farms: assessed.length,
        high_risk_farms: assessed.filter(r => r.latest.result.risk_category === 'high').length,
        high_risk_districts: districts.filter(d => d.is_high_risk_district).length,
        average_score: round(mean(assessed.map(r => Number(r.latest.result.overall_score)))),
        score_scale: '0-100',
        risk_levels: breakdown(assessed.map(r => r.latest.result.risk_category), ['high', 'medium', 'low']),
        district_risk_disclaimer: 'Demo data: a district is high risk when 30% or more of its assessed farms are high risk.',
        compliance_percentage: round(pct), compliance_level: pct === null ? null : complianceLevelFor(pct),
        compliance_levels: breakdown(assessed.map(r => r.latest.result.compliance_level), LEVELS),
        districts, pins,
        pins_without_coordinates: assessed.length - pins.length,
    };
});
