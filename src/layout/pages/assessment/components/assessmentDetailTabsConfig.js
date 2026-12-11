import { Building2, ClipboardList, BarChart2, ListChecks, AlertTriangle, ClipboardCheck } from 'lucide-react';

const BASE_TABS = [
  { key: 'farm', label: 'Farm', shortLabel: 'Farm', icon: Building2 },
  { key: 'assessment_info', label: 'Assessment Info', shortLabel: 'Info', icon: ClipboardList },
  { key: 'past_assessments', label: 'Past Assessment Records', shortLabel: 'Past Records', icon: ClipboardCheck },
  { key: 'scoring', label: 'Scoring', shortLabel: 'Scoring', icon: BarChart2 },
  { key: 'checklist', label: 'Checklist Responses', shortLabel: 'Checklist', icon: ListChecks },
];

export const buildAssessmentDetailTabs = (ncCount, activeNcCount, assessmentType) => {
  // A follow-up exists to resolve prior NCs — once none remain active, its own
  // resolved history isn't worth a tab; that audit trail lives on the original
  // assessment where the NC was first raised.
  const isFollowUp = assessmentType === 'follow_up';
  // A Planned assessment is the origin of its NCs, so its tab counts the full
  // history (active + resolved) rather than collapsing to "(resolved)".
  const isPlanned = assessmentType === 'planned';
  const showTab = isFollowUp ? activeNcCount > 0 : ncCount > 0;
  const displayCount = isPlanned ? ncCount : activeNcCount;

  return showTab
    ? [...BASE_TABS.slice(0, 4),
    {
      key: 'non_compliances',
      label: displayCount > 0 ? `Non-Compliances (${displayCount})` : 'Non-Compliances (resolved)',
      shortLabel: displayCount > 0 ? `NC (${displayCount})` : 'NC',
      icon: AlertTriangle
    },
    BASE_TABS[4]]
    : BASE_TABS;
};
