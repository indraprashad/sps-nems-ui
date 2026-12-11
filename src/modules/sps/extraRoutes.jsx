// Extra SPS admin pages, registered here so the SPS router (SpsModule.jsx)
// and the SPS sidebar (components/Layout.jsx) pick them up automatically.
// Each entry: { path, perm, label, icon, Component, section? }
//   path  - relative to /sps, e.g. 'access-review'
//   perm  - permission key checked by the route Guard (lib/permissions.js)
//   label - sidebar text; icon - a lucide-react@0.363 icon component
//   section - optional sidebar heading, e.g. 'Administration'
export const EXTRA_ROUTES = [];
