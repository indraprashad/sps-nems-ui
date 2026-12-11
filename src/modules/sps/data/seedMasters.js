const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

export function buildMasters() {
  let seq = 0;
  const masters = [];
  const add = (type, name, x = {}) => {
    seq += 1;
    const r = {
      id: `m${seq}`, type, name, code: x.code || null, parentId: x.parentId || null,
      active: x.active ?? true, effectiveFrom: x.from || '2026-01-01', effectiveTo: x.to || null,
      sortOrder: seq, createdAt: daysAgo(300),
    };
    masters.push(r);
    return r;
  };

  add('origin', 'Bhutan SPS Notification', { code: 'BTN' });
  add('origin', 'Foreign SPS Notification', { code: 'FOREIGN' });
  add('origin', 'Other related SPS Enquiries', { code: 'OTHER' });

  add('source', 'Domestic', { code: 'DOMESTIC' });
  add('source', 'International', { code: 'INTERNATIONAL' });
  add('source', 'Enquiry raised by Bhutan', { code: 'BHUTAN' });

  const subs = {
    FOOD: ['Food Safety', ['Food additives', 'Contaminants & residues', 'Labelling', 'Microbiological criteria']],
    PLANT: ['Plant Health', ['Pest risk analysis', 'Phytosanitary certification', 'Quarantine pests']],
    ANIMAL: ['Animal Health', ['Animal disease control', 'Veterinary certification', 'Animal feed']],
    OTHERS: ['Others', ['General']],
  };
  Object.entries(subs).forEach(([code, [name, list]]) => {
    const c = add('category', name, { code });
    list.forEach((s) => add('subcategory', s, { parentId: c.id }));
  });

  ['Import', 'Export', 'Domestic', 'General enquiries'].forEach((n) => add('related', n, { code: n.slice(0, 3).toUpperCase() }));

  [['BTN', 'Bhutan'], ['IND', 'India'], ['BGD', 'Bangladesh'], ['NPL', 'Nepal'], ['THA', 'Thailand'],
    ['CHN', 'China'], ['JPN', 'Japan'], ['EU', 'European Union'], ['USA', 'United States'],
    ['AUS', 'Australia'], ['SGP', 'Singapore'], ['LKA', 'Sri Lanka']]
    .forEach(([code, n]) => add('country', n, { code }));

  ['Email', 'Telephone', 'WTO ePing', 'Official letter', 'In-person meeting'].forEach((n) => add('channel', n));
  add('channel', 'Fax', { active: false, to: '2026-06-30' });

  add('actionBy', 'BFDA', { code: 'BFDA' });
  add('actionBy', 'Competent Authority', { code: 'CA' });
  add('actionBy', 'Other Entity', { code: 'OTHER' });

  add('competentAuthority', 'Department of Agriculture (DoA)', { code: 'DOA' });
  add('competentAuthority', 'Department of Livestock (DoL)', { code: 'DOL' });
  add('competentAuthority', 'Department of Trade (DoT)', { code: 'DOT' });
  add('competentAuthority', 'National Plant Protection Centre (NPPC)', { code: 'NPPC' });

  add('actionType', 'Response sent', { code: 'RESPONSE_SENT' });
  add('actionType', 'Response received', { code: 'RESPONSE_RECEIVED' });
  add('actionType', 'Other action', { code: 'OTHER' });

  ['India – SPS Enquiry Point (FSSAI)', 'Thailand – ACFS SPS Enquiry Point', 'Japan – MAFF SPS Enquiry Point',
    'European Union – DG SANTE SPS Enquiry Point', 'Bangladesh – SPS Enquiry Point (MoA)']
    .forEach((n) => add('wtoNep', n));

  ['Official email domain verified', 'Verified against WTO NEP list', 'Telephone call-back', 'Not verified']
    .forEach((n) => add('verification', n));

  add('closureReason', 'Withdrawn by enquirer', { code: 'WITHDRAWN' });
  add('closureReason', 'Duplicate enquiry', { code: 'DUPLICATE' });
  add('closureReason', 'No response required', { code: 'NO_RESPONSE' });
  add('closureReason', 'Superseded by new notification', { code: 'SUPERSEDED' });

  add('classification', 'Public', { code: 'PUBLIC' });
  add('classification', 'Internal', { code: 'INTERNAL' });
  add('classification', 'Confidential', { code: 'CONFIDENTIAL' });
  add('classification', 'Trade-sensitive', { code: 'TRADE' });

  add('role', 'NEP Manager', { code: 'MANAGER' });
  add('role', 'NEP Focal', { code: 'FOCAL' });
  add('role', 'Read-only User', { code: 'READONLY' });

  return masters;
}
