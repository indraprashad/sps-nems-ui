const ago = (n) => new Date(Date.now() - n * 86400000).toISOString();
const day = (n) => ago(n).slice(0, 10);
const REFS = ['K7QM-2HXP', 'R4TW-9BNC', 'ZP3H-QK8D', 'M8VA-6JRT', 'C2NX-T5WE', 'H9KD-3PZU', 'W6RB-Y4MF',
  'T3JC-8QVN', 'B5ZE-K2HA', 'P7UG-M9XS', 'N4FY-6TCR', 'E8DQ-W3KJ', 'J2MS-R7PB',
  'Q6TN-4WXD', 'V3HC-8KMS', 'G9PR-2ZBE'];

export function buildRecords(db) {
  const M = (type, key) => db.masters.find((m) => m.type === type && (m.code === key || m.name === key))?.id || '';
  const sub = (name) => M('subcategory', name);
  let n = 0;

  const enquiry = (x) => {
    const ref = x.status === 'DRAFT' ? null : `SPS-2026-${REFS[n]}`;
    n += 1;
    const e = {
      id: `e${n}`, ref, status: x.status || 'OPEN', archived: x.status === 'CLOSED',
      originId: M('origin', x.origin), sourceId: x.source ? M('source', x.source) : '',
      categoryId: M('category', x.cat), subcategoryId: x.sub ? sub(x.sub) : '', relatedId: M('related', x.rel || 'IMP'),
      entity: x.entity || '', countryRaisingId: M('country', x.from), countryReceivingId: M('country', x.to),
      date: day(x.age), channelId: M('channel', x.channel || 'Email'), notificationNo: x.notif || '',
      wtoNepId: '', verificationId: x.verify ? M('verification', x.verify) : '',
      classificationId: M('classification', x.cls || 'INTERNAL'), summary: x.summary,
      actionTypeId: '', actionById: '', competentAuthorityId: '', actionDate: '', actionSummary: '',
      notificationFiles: [], supportingFiles: [], createdBy: x.by || 'u3', receivedAt: ago(x.age),
      updatedAt: ago(x.age), registeredAt: x.status === 'DRAFT' ? null : ago(x.age), registeredBy: x.by || 'u3',
      closedAt: null, closedBy: null, closureReasonId: '', closureNote: '', closedWithoutResponse: false,
      reopenCount: 0, reopenedAt: null, reopenHistory: [], versions: [], migrated: !!x.migrated,
      sourceFileRef: x.migrated ? 'SPS_Register_2025.xlsx (row 14)' : '',
    };
    db.enquiries.push(e);
    return e;
  };

  let f = 0;
  const followUp = (e, type, by, age, summary, x = {}) => {
    f += 1;
    const no = db.followUps.filter((y) => y.enquiryId === e.id).length + 1;
    const fu = {
      id: `f${f}`, fuNo: `${e.ref}-FU${no}`, enquiryId: e.id, actionTypeId: M('actionType', type),
      actionById: M('actionBy', by), competentAuthorityId: x.ca ? M('competentAuthority', x.ca) : '',
      date: day(age), summary, files: [], createdBy: x.user || 'u3', createdAt: ago(age),
      correctsId: null, correctionReason: '', supersededById: null, linkedToId: x.link || null, linkHistory: [],
    };
    db.followUps.push(fu);
    return fu;
  };

  const close = (e, age, note, reason) => {
    Object.assign(e, { status: 'CLOSED', archived: true, closedAt: ago(age), closedBy: 'u3', closureNote: note,
      closureReasonId: reason ? M('closureReason', reason) : '', closedWithoutResponse: !!reason });
  };

  const e1 = enquiry({ origin: 'BTN', cat: 'FOOD', sub: 'Contaminants & residues', from: 'IND', to: 'BTN', age: 40, channel: 'WTO ePing', notif: 'G/SPS/N/BTN/12', summary: 'India requests clarification on the maximum residue limits proposed for pesticide residues in imported rice.', verify: 'Verified against WTO NEP list' });
  const a = followUp(e1, 'OTHER', 'CA', 36, 'Forwarded to DoA for technical input on MRL values.', { ca: 'DOA' });
  followUp(e1, 'RESPONSE_RECEIVED', 'CA', 30, 'DoA provided technical justification and Codex references.', { ca: 'DOA', link: a.id });
  enquiry({ origin: 'BTN', cat: 'FOOD', sub: 'Contaminants & residues', from: 'THA', to: 'BTN', age: 25, notif: 'G/SPS/N/BTN/12', summary: 'Thailand asks whether the proposed MRLs apply to parboiled rice.', cls: 'TRADE' });
  const e3 = enquiry({ origin: 'FOREIGN', cat: 'PLANT', sub: 'Phytosanitary certification', rel: 'EXP', from: 'BTN', to: 'EU', age: 60, notif: 'G/SPS/N/EU/745/Add.1', summary: 'Bhutan seeks clarification on new phytosanitary certificate requirements for cardamom exports.', by: 'u4' });
  const s = followUp(e3, 'RESPONSE_SENT', 'BFDA', 55, 'Formal enquiry sent to the EU SPS Enquiry Point.', { user: 'u4' });
  followUp(e3, 'RESPONSE_RECEIVED', 'OTHER', 41, 'EU confirmed that the additional declaration applies from 1 Jan 2027.', { user: 'u4', link: s.id });
  close(e3, 38, 'Clarification received and shared with exporters through DoT.');
  const e4 = enquiry({ origin: 'OTHER', source: 'DOMESTIC', entity: 'Druk Agro Exporters Association', cat: 'ANIMAL', sub: 'Veterinary certification', rel: 'EXP', from: 'BTN', to: 'BTN', age: 20, channel: 'Telephone', summary: 'Exporter association asks which veterinary certificate is needed for dairy exports to Bangladesh.' });
  followUp(e4, 'OTHER', 'CA', 18, 'Requested DoL to confirm certificate template.', { ca: 'DOL' });
  enquiry({ origin: 'OTHER', source: 'INTERNATIONAL', entity: 'Nepal Department of Food Technology', cat: 'FOOD', sub: 'Labelling', from: 'NPL', to: 'BTN', age: 9, summary: 'Request for Bhutan labelling requirements for packaged spices.' });
  const e6 = enquiry({ origin: 'OTHER', source: 'BHUTAN', entity: 'BFDA SPS Enquiry Point', cat: 'PLANT', sub: 'Quarantine pests', rel: 'IMP', from: 'BTN', to: 'AUS', age: 75, summary: 'Bhutan requests Australia\'s quarantine pest list for apple imports.' });
  followUp(e6, 'RESPONSE_SENT', 'BFDA', 70, 'Enquiry letter sent to Australia.');
  close(e6, 64, 'Australia shared the pest list; recorded for NPPC.');
  const e7 = enquiry({ origin: 'FOREIGN', cat: 'FOOD', sub: 'Food additives', from: 'BTN', to: 'JPN', age: 100, notif: 'G/SPS/N/JPN/1102', summary: 'Query on Japan\'s revised food additive standards for instant noodles.', migrated: true });
  close(e7, 90, 'Enquirer withdrew the request after Japan published guidance.', 'WITHDRAWN');
  enquiry({ origin: 'BTN', cat: 'ANIMAL', sub: 'Animal disease control', from: 'CHN', to: 'BTN', age: 130, notif: 'G/SPS/N/BTN/9/Rev.1', summary: 'China asks about HPAI zoning measures in the revised notification.' });
  enquiry({ origin: 'OTHER', source: 'DOMESTIC', entity: 'Thimphu Importers Group', cat: 'PLANT', from: 'BTN', to: 'BTN', age: 3, status: 'DRAFT', summary: 'Draft: import permit question for seed potatoes.' });
  enquiry({ origin: 'FOREIGN', cat: 'FOOD', from: 'BTN', to: 'IND', age: 12, status: 'DRAFT', notif: '', summary: 'Draft: question on India FSSAI import clearance.', by: 'u4' });
  enquiry({ origin: 'BTN', cat: 'PLANT', sub: 'Pest risk analysis', from: 'BGD', to: 'BTN', age: 150, notif: 'G/SPS/N/BTN/10', summary: 'Bangladesh asks for the pest risk analysis supporting orange import conditions.' });
  const e12 = enquiry({ origin: 'OTHER', source: 'INTERNATIONAL', entity: 'Singapore Food Agency', cat: 'FOOD', sub: 'Microbiological criteria', from: 'SGP', to: 'BTN', age: 170, summary: 'Request for microbiological criteria applied to Bhutanese ready-to-eat products.' });
  followUp(e12, 'RESPONSE_SENT', 'BFDA', 160, 'Shared BFDA microbiological criteria guideline.');
  close(e12, 158, 'Response accepted by SFA.');

  // Recent closures without a response, for the monthly Manager review (FRD 5.4.2 BL21).
  const e13 = enquiry({ origin: 'OTHER', source: 'DOMESTIC', entity: 'Paro Dairy Cooperative', cat: 'ANIMAL', sub: 'Animal feed', from: 'BTN', to: 'BTN', age: 48, channel: 'Telephone', summary: 'Cooperative asks whether imported mineral mixtures need an import permit.' });
  close(e13, 26, 'Same question as an enquiry already answered the week before.', 'DUPLICATE');
  const e14 = enquiry({ origin: 'FOREIGN', cat: 'PLANT', sub: 'Quarantine pests', from: 'BTN', to: 'THA', age: 52, notif: 'G/SPS/N/THA/688', summary: 'Review of Thailand\'s updated quarantine pest list for citrus.', by: 'u4' });
  close(e14, 33, 'Notification was for information only; no comments needed.', 'NO_RESPONSE');
  const e15 = enquiry({ origin: 'BTN', cat: 'FOOD', sub: 'Labelling', from: 'NPL', to: 'BTN', age: 60, notif: 'G/SPS/N/BTN/11', summary: 'Nepal asks about the labelling transition period in the draft regulation.', cls: 'CONFIDENTIAL' });
  close(e15, 29, 'Superseded by the revised notification G/SPS/N/BTN/11/Rev.1.', 'SUPERSEDED');
}
