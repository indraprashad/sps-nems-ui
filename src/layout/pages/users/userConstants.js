export { DZONGKHAGS } from '../../../constants/locationConstants';

export const ROLE_ADMIN = 'admin';
export const ROLE_SUPERVISOR = 'supervisor';
export const ROLE_FOCAL_OFFICER = 'focal_officer';
export const ROLE_INSPECTOR = 'inspector';
export const ROLE_READ_ONLY = 'read_only';

export const ROLES = [
  { value: ROLE_ADMIN, label: 'Admin' },
  { value: ROLE_SUPERVISOR, label: 'Supervisor' },
  { value: ROLE_FOCAL_OFFICER, label: 'Focal Officer' },
  { value: ROLE_INSPECTOR, label: 'Inspector' },
  { value: ROLE_READ_ONLY, label: 'Read Only' },
];

export const JURISDICTION_SCOPED_ROLES = [ROLE_FOCAL_OFFICER, ROLE_SUPERVISOR];

// Allow-lists, so an unknown or misspelt role gets no write UI (default deny).
export const WRITE_ROLES = [ROLE_ADMIN, ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER, ROLE_INSPECTOR];
export const FIELD_ROLES = [ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER, ROLE_INSPECTOR];

export const NON_COMPLIANCE_ALLOWED_ROLES = [ROLE_ADMIN, ROLE_SUPERVISOR, ROLE_FOCAL_OFFICER, ROLE_INSPECTOR];

export const ROLE_COLORS = {
  [ROLE_ADMIN]: '#c2410c',
  [ROLE_SUPERVISOR]: '#9333ea',
  [ROLE_FOCAL_OFFICER]: '#0369a1',
  [ROLE_INSPECTOR]: '#1a6b58',
  [ROLE_READ_ONLY]: '#6b7280',
};

export const EMPTY_FORM = {
  username: '',
  full_name: '',
  email: '',
  employee_id: '',
  role: 'inspector',
  dzongkhag: 'Thimphu',
  office: '',
  phone: '',
};

export { DEFAULT_PAGE_LIMIT, PAGE_LIMIT_OPTIONS } from '../../../constants/pagination';
