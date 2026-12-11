/** SPS-NEMS lives under this prefix inside the bfda-web shell. */
export const SPS_BASE = '/sps';

/** Maps an SPS-internal path ('/enquiries/1') to its app URL ('/sps/enquiries/1'). */
export const spsPath = (p = '/') => (p === '/' ? SPS_BASE : `${SPS_BASE}${p.startsWith('/') ? p : `/${p}`}`);
