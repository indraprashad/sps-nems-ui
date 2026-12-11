import { LayoutDashboard, Users, BookOpen, Egg, PiggyBank, FileText, Map, SlidersHorizontal, AlertTriangle, ClipboardCheck, ClipboardList, History } from 'lucide-react';
import { NON_COMPLIANCE_ALLOWED_ROLES, ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER, ROLE_INSPECTOR } from '../../pages/users/userConstants';

const MY_ASSESSMENTS_ROLES = [ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER, ROLE_INSPECTOR];

export const navItems = [
  {
    id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', children: [
      { id: 'dashboard-pig-farm', label: 'Pig Farm', icon: PiggyBank, path: '/dashboard?farm_type=pig_farm' },
      { id: 'dashboard-poultry-farm', label: 'Poultry Farm', icon: Egg, path: '/dashboard?farm_type=poultry_farm' },
    ]
  },
  { id: 'user-management', label: 'User Management', icon: Users, path: '/administration', adminOnly: true },
  { id: 'scoring-config', label: 'Scoring Config', icon: SlidersHorizontal, path: '/scoring-config', adminOnly: true },
  { id: 'checklist', label: 'Checklist', icon: ClipboardCheck, path: '/checklist', adminOnly: true },
  { id: 'audit-logs', label: 'Audit Logs', icon: History, path: '/audit-logs', adminOnly: true },
  { id: 'assessments', label: 'Assessments', icon: BookOpen, path: '/assessments' },
  { id: 'my-assessments', label: 'My Assessments', icon: ClipboardList, path: '/assessments?inspector_id=me', allowedRoles: MY_ASSESSMENTS_ROLES },
  { id: 'poultry-farm', label: 'Poultry Farm', icon: Egg, path: '/farm-registry?farm_type=poultry_farm' },
  { id: 'pig-farm', label: 'Pig Farm', icon: PiggyBank, path: '/farm-registry?farm_type=pig_farm' },
  { id: 'non-compliances', label: 'Non-Compliances', icon: AlertTriangle, path: '/non-compliances', allowedRoles: NON_COMPLIANCE_ALLOWED_ROLES },
  { id: 'reports', label: 'Reports', icon: FileText, path: '/reports' },
  {
    id: 'risk-map', label: 'Risk Map', icon: Map, path: '/risk-map', hideParentLink: true, children: [
      { id: 'risk-map-pig-farm', label: 'Pig Farm', icon: PiggyBank, path: '/risk-map?farm_type=pig_farm' },
      { id: 'risk-map-poultry-farm', label: 'Poultry Farm', icon: Egg, path: '/risk-map?farm_type=poultry_farm' },
    ]
  },
];
