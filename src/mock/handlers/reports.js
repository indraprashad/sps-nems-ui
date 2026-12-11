import { route, raw, MockError } from '../router';
import { db } from '../db';
import { assessmentDetail } from '../lib/serialize';
import { buildPdf } from '../lib/pdf';

const TITLES = {
    'improvement-notice': 'Improvement Notice',
    'compliance-report': 'Biosecurity Compliance Report',
    'suspension-report': 'Notice of Suspension',
};

const fileHeaders = (name, type) => ({ 'content-type': type, 'content-disposition': `attachment; filename="${name}"` });

const reportLines = (kind, d) => {
    const farm = d.farm;
    const lines = [
        { text: 'Bhutan Food and Drug Authority', bold: true, size: 15 },
        { text: 'National Animal Biosecurity Assessment System (demo)', size: 10 },
        { text: '' },
        { text: TITLES[kind], bold: true, size: 14 },
        { text: `Reference: ${d.reference_no ?? '-'}    Assessed: ${String(d.assessed_at).slice(0, 10)}` },
        { text: `Farm: ${farm?.profile?.owner_name ?? '-'} (${farm?.application_no ?? 'not registered'})` },
        { text: `Location: ${[farm?.location?.village, farm?.location?.gewog, farm?.location?.dzongkhag].filter(Boolean).join(', ')}` },
        { text: `Inspector: ${d.inspector_name ?? '-'}, ${d.inspector_office ?? ''}` },
        { text: `Overall score: ${d.overall_score ?? '-'}%   Band: ${d.performance_band ?? '-'}   Compliance: ${d.compliance_percentage ?? '-'}% (${d.compliance_level ?? '-'})` },
        { text: '' },
    ];
    const ncs = d.non_compliances;
    if (kind === 'compliance-report') {
        lines.push({ text: 'Item scores', bold: true });
        d.responses.forEach(r => lines.push({ text: `${r.checklist_item_id}  [${r.score ?? 'N/A'}]  ${r.question_text ?? ''}`, size: 9 }));
    } else {
        lines.push({ text: kind === 'suspension-report'
            ? 'Operations are suspended until the critical non-compliances below are corrected and verified.'
            : 'You are required to correct the non-compliances below within 30 days.' });
        lines.push({ text: '' }, { text: `Non-compliances (${ncs.length})`, bold: true });
        ncs.forEach(nc => {
            const q = d.responses.find(r => r.checklist_item_id === nc.checklist_item_id)?.question_text ?? '';
            lines.push({ text: `${nc.checklist_item_id} (score ${nc.score_at_identification}, ${nc.status}): ${q}`, size: 9 });
            lines.push({ text: `   Action: ${nc.nc_description}`, size: 9 });
        });
    }
    lines.push({ text: '' }, { text: 'Issued by: Indra Adhikari, BFDA Head Office' });
    return lines;
};

Object.keys(TITLES).forEach(kind => route('GET', `/reports/${kind}/:id`, ({ params }) => {
    const a = db.assessments.find(x => x.id === params.id);
    if (!a) throw new MockError(404, 'Assessment not found');
    const d = assessmentDetail(db, a);
    return raw(buildPdf(reportLines(kind, d)), fileHeaders(`${kind}-${d.reference_no ?? a.id}.pdf`.replace(/\//g, '-'), 'application/pdf'));
}));

const csvCell = (v) => {
    const s = String(v ?? '');
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // no spreadsheet formula injection
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

route('GET', '/reports/export/excel', ({ query }) => {
    const rows = db.assessments.filter(a => a.sync_status === 'synced').map(a => assessmentDetail(db, a)).filter(d =>
        (!query.date_from || d.assessed_at >= query.date_from)
        && (!query.date_to || d.assessed_at.slice(0, 10) <= query.date_to)
        && (!query.dzongkhag_id || d.farm?.dzongkhag_id === query.dzongkhag_id)
        && (!query.farm_type || d.farm?.farm_type === query.farm_type)
        && (!query.compliance_status || d.compliance_status === query.compliance_status));
    const header = ['Reference', 'Assessed', 'Type', 'Farm type', 'Owner', 'Application no', 'Dzongkhag', 'Gewog', 'Inspector', 'Score %', 'Band', 'Risk', 'Compliance %', 'Compliance level', 'Status', 'NCs'];
    const body = rows.map(d => [
        d.reference_no, d.assessed_at.slice(0, 10), d.assessment_type, d.farm?.farm_type, d.farm?.profile?.owner_name,
        d.farm?.application_no, d.farm?.location?.dzongkhag, d.farm?.location?.gewog, d.inspector_name,
        d.overall_score, d.performance_band, d.risk_category, d.compliance_percentage, d.compliance_level,
        d.compliance_status, d.non_compliances.length,
    ]);
    const csv = '﻿' + [header, ...body].map(r => r.map(csvCell).join(',')).join('\r\n');
    const stamp = new Date().toISOString().slice(0, 10);
    return raw(new Blob([csv], { type: 'text/csv' }), fileHeaders(`nabas-assessments-${stamp}.csv`, 'text/csv'));
});
