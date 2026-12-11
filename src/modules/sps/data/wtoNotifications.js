/**
 * Mock WTO SPS notification registry (stands in for WTO ePing / SPS IMS, FRD 5.3.4 BL21).
 * Fictional sample data shaped like real WTO SPS notifications.
 */
export const WTO_NOTIFICATIONS = [
  { symbol: 'G/SPS/N/BTN/9', member: 'Bhutan', title: 'Measures to control highly pathogenic avian influenza (HPAI)', products: 'Live poultry, poultry meat and eggs', distributedOn: '2025-11-04', commentDeadline: '2026-01-03' },
  { symbol: 'G/SPS/N/BTN/9/Rev.1', member: 'Bhutan', title: 'Revised HPAI zoning and compartmentalisation measures', products: 'Live poultry, poultry meat and eggs', distributedOn: '2026-07-01', commentDeadline: '2026-08-30' },
  { symbol: 'G/SPS/N/BTN/10', member: 'Bhutan', title: 'Import conditions for fresh oranges based on pest risk analysis', products: 'Fresh citrus fruit (HS 0805)', distributedOn: '2026-05-12', commentDeadline: '2026-07-11' },
  { symbol: 'G/SPS/N/BTN/11', member: 'Bhutan', title: 'Draft food labelling regulation for pre-packaged food', products: 'Pre-packaged food', distributedOn: '2026-09-02', commentDeadline: '2026-11-01' },
  { symbol: 'G/SPS/N/BTN/12', member: 'Bhutan', title: 'Maximum residue limits for pesticides in rice', products: 'Rice (HS 1006)', distributedOn: '2026-10-15', commentDeadline: '2026-12-14' },
  { symbol: 'G/SPS/N/EU/745', member: 'European Union', title: 'Phytosanitary certificate requirements for spices', products: 'Cardamom, ginger and other spices', distributedOn: '2026-03-20', commentDeadline: '2026-05-19' },
  { symbol: 'G/SPS/N/EU/745/Add.1', member: 'European Union', title: 'Addendum: additional declaration for cardamom', products: 'Cardamom (HS 0908)', distributedOn: '2026-09-10', commentDeadline: null },
  { symbol: 'G/SPS/N/JPN/1102', member: 'Japan', title: 'Revision of specifications and standards for food additives', products: 'Processed food, instant noodles', distributedOn: '2026-02-08', commentDeadline: '2026-04-09' },
  { symbol: 'G/SPS/N/THA/688', member: 'Thailand', title: 'Updated list of quarantine pests for citrus imports', products: 'Citrus fruit and plants for planting', distributedOn: '2026-08-21', commentDeadline: '2026-10-20' },
  { symbol: 'G/SPS/N/IND/310', member: 'India', title: 'Draft food safety standards for contaminants in spices', products: 'Spices and condiments', distributedOn: '2026-11-18', commentDeadline: '2027-01-17' },
];

/**
 * Simulated lookup of a WTO SPS notification by document symbol.
 * Returns { found: true, ...record, commentPeriodOpen } or { found: false }.
 */
export function lookupWtoNotification(symbol) {
  const s = String(symbol || '').trim();
  const n = WTO_NOTIFICATIONS.find((x) => x.symbol.toLowerCase() === s.toLowerCase());
  if (!n) return { found: false, symbol: s, message: 'No WTO SPS notification with this symbol was found in ePing (demo registry).' };
  const today = new Date().toISOString().slice(0, 10);
  return { found: true, ...n, commentPeriodOpen: !!n.commentDeadline && n.commentDeadline >= today };
}
