import React from 'react'
import { ROLE_ADMIN } from '../layout/pages/users/userConstants'

export const protectedRoutes = [
  {
    path: 'administration',
    component: React.lazy(() => import('../layout/pages/users/UserManagement')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'dashboard',
    component: React.lazy(() => import('../layout/pages/dashboard/Dashboard'))
  },
  {
    path: 'assessments',
    component: React.lazy(() => import('../layout/pages/assessment/Assessment'))
  },
  {
    path: 'assessments/new',
    component: React.lazy(() => import('../layout/pages/assessment/CreateAssessment'))
  },
  {
    path: 'assessments/:assessment_id',
    component: React.lazy(() => import('../layout/pages/assessment/AssessmentDetail'))
  },
  {
    path: 'assessments/:assessment_id/follow-up',
    component: React.lazy(() => import('../layout/pages/assessment/CreateFollowUp'))
  },
  {
    path: 'farm-registry',
    component: React.lazy(() => import('../layout/pages/farm/FarmRegistry'))
  },
  {
    path: 'farm-registry/:farm_id',
    component: React.lazy(() => import('../layout/pages/farm/FarmDetail'))
  },
  {
    path: 'reports',
    component: React.lazy(() => import('../layout/pages/reports/Reports'))
  },
  {
    path: 'risk-map',
    component: React.lazy(() => import('../layout/pages/risk/RiskMap'))
  },
  {
    path: 'non-compliances',
    component: React.lazy(() => import('../layout/pages/non-compliance/NonCompliance'))
  },
  {
    path: 'scoring-config',
    component: React.lazy(() => import('../layout/pages/settings/ScoringConfig')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'checklist',
    component: React.lazy(() => import('../layout/pages/checklist/ChecklistManagement')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'checklist/new',
    component: React.lazy(() => import('../layout/pages/checklist/ChecklistItemForm')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'checklist/:item_id/edit',
    component: React.lazy(() => import('../layout/pages/checklist/ChecklistItemForm')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'audit-logs',
    component: React.lazy(() => import('../layout/pages/audit/AuditLogs')),
    allowedRoles: [ROLE_ADMIN],
  },
  {
    path: 'notifications',
    component: React.lazy(() => import('../layout/pages/notifications/Notifications'))
  },
  {
    path: 'profile',
    component: React.lazy(() => import('../layout/pages/profile/Profile'))
  },
]
