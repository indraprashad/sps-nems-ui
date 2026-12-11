// Mirrors the backend's scoring rules closely enough for a demo:
// - each item is scored 0-3; null = N/A and is left out
// - domain/overall score = mean item score as a percentage of 3
// - performance band from the scoring config; risk follows the band
// - compliance % = share of scored items at 2 (Good) or 3 (Excellent), BRD FR-29
// - every item scored 0-1 raises a non-compliance (NC)
const NC_THRESHOLD = 1;
const RISK_BY_BAND = { poor: 'high', fair: 'medium', good: 'low', excellent: 'low' };

export const complianceLevelFor = (pct) => {
    if (pct >= 80) return 'high';
    if (pct >= 60) return 'moderate';
    if (pct >= 40) return 'low';
    if (pct >= 20) return 'very_low';
    return 'critically_low';
};

export const bandFor = (score, config) => {
    const s = Math.round(score);
    const hit = config.find(b => s >= Number(b.min_score) && s <= Number(b.max_score));
    return hit?.band ?? (s > 50 ? 'good' : 'poor');
};

const pctOf = (scores) => (scores.length ? (scores.reduce((a, b) => a + b, 0) / (scores.length * 3)) * 100 : 0);

export const scoreAssessment = (responses, itemsById, config) => {
    const scored = responses.filter(r => r.score !== null && r.score !== undefined && r.score !== '');
    const byDomain = {};
    scored.forEach(r => {
        const domain = itemsById[r.checklist_item_id]?.domain ?? 'other';
        (byDomain[domain] ||= []).push(Number(r.score));
    });
    const domainScores = Object.fromEntries(
        Object.entries(byDomain).map(([d, list]) => [d, pctOf(list).toFixed(2)]));
    const overall = pctOf(scored.map(r => Number(r.score)));
    const band = bandFor(overall, config);
    const good = scored.filter(r => Number(r.score) >= 2).length;
    const compliancePct = scored.length ? (good / scored.length) * 100 : 0;
    const ncItems = scored.filter(r => Number(r.score) <= NC_THRESHOLD);
    return {
        overall_score: overall.toFixed(2),
        performance_band: band,
        risk_category: RISK_BY_BAND[band],
        compliance_status: ncItems.length ? 'non_compliant' : 'compliant',
        compliance_percentage: compliancePct.toFixed(2),
        compliance_level: complianceLevelFor(compliancePct),
        domain_scores: domainScores,
        nc_items: ncItems,
    };
};

export const isNcScore = (score) => score !== null && score !== undefined && score !== '' && Number(score) <= NC_THRESHOLD;
