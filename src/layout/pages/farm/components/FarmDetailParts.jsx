import { CheckCircle2, XCircle } from 'lucide-react';
import { STATE_COLORS } from '../farmConstants';
import { StatusPill } from '../../../../components/ui';
import { titleCase } from '../../../../utils/format';

export const StateBadge = ({ state }) => (
  <StatusPill label={titleCase(state)} color={STATE_COLORS[state] ?? '#6b7280'} />
);

export const BoolField = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">{label}</p>
    <div className="flex items-center gap-1.5 text-sm font-medium">
      {value
        ? <><CheckCircle2 className="w-4 h-4 text-emerald-600" /><span className="text-emerald-700">Yes</span></>
        : <><XCircle className="w-4 h-4 text-gray-400" /><span className="text-gray-500">No</span></>}
    </div>
  </div>
);

export const Card = ({ icon: Icon, title, action, children }) => (
  <div className="bg-white rounded-xl p-5 space-y-4">
    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-forest-2" />}
        <h3 className="text-sm font-bold text-ink uppercase tracking-wide">{title}</h3>
      </div>
      {action}
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">{children}</div>
  </div>
);

