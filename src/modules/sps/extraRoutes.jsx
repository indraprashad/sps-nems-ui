import { Braces, CalendarClock, FileUp, Grid3x3, ListChecks, MailCheck, Scale, UserCheck } from 'lucide-react';
import NotificationTemplates from './pages/admin/NotificationTemplates';
import AccessMatrix from './pages/admin/AccessMatrix';
import AccessReview from './pages/admin/AccessReview';
import Delegations from './pages/admin/Delegations';
import Retention from './pages/admin/Retention';
import DataMigration from './pages/admin/DataMigration';
import AdminExport from './pages/admin/AdminExport';
import NoResponseReview from './pages/admin/NoResponseReview';

// Extra SPS admin pages, registered here so the SPS router (SpsModule.jsx)
// and the SPS sidebar (components/LayoutSidebar.jsx) pick them up automatically.
// Each entry: { path, perm, label, icon, Component, section? }
//   path  - relative to /sps, e.g. 'access-review'
//   perm  - permission key checked by the route Guard (lib/permissions.js)
//   label - sidebar text; icon - a lucide-react@0.363 icon component
//   section - optional sidebar heading, e.g. 'Administration'
export const EXTRA_ROUTES = [
  { path: 'no-response-review', perm: 'reopen.approve', label: 'No-response Review', icon: ListChecks, Component: NoResponseReview, section: 'Administration' },
  { path: 'templates', perm: 'masters', label: 'Notification Templates', icon: MailCheck, Component: NotificationTemplates, section: 'Administration' },
  { path: 'access-matrix', perm: 'users', label: 'Access Control Matrix', icon: Grid3x3, Component: AccessMatrix, section: 'Administration' },
  { path: 'access-review', perm: 'users', label: 'Access Review', icon: UserCheck, Component: AccessReview, section: 'Administration' },
  { path: 'delegations', perm: 'users', label: 'Delegations', icon: CalendarClock, Component: Delegations, section: 'Administration' },
  { path: 'retention', perm: 'settings', label: 'Retention & Disposal', icon: Scale, Component: Retention, section: 'Administration' },
  { path: 'migration', perm: 'settings', label: 'Data Migration', icon: FileUp, Component: DataMigration, section: 'Administration' },
  { path: 'admin-export', perm: 'audit', label: 'Admin Data Export', icon: Braces, Component: AdminExport, section: 'Administration' },
];
