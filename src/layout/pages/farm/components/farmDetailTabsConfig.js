import { Info, User, MapPin, ClipboardCheck } from 'lucide-react';

export const FARM_DETAIL_TABS = [
  { key: 'farm_info', label: 'Farm Information', shortLabel: 'Info', icon: Info },
  { key: 'owner_profile', label: 'Owner & Profile', shortLabel: 'Owner', icon: User },
  { key: 'assessments', label: 'Past Assessment Records', shortLabel: 'Assessments', icon: ClipboardCheck },
  { key: 'location', label: 'Location', shortLabel: 'Location', icon: MapPin },
];
