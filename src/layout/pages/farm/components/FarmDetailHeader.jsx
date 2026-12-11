import { useNavigate } from 'react-router-dom';
import { ArrowLeft, PlusCircle, Clock, CheckCheck, Ban, FileEdit, AlertCircle } from 'lucide-react';
import { FARM_TYPE_LABEL, STATE_COLORS } from '../farmConstants';
import { Btn } from './ui';

const STATE_INFO = {
  drafted: { label: 'Draft', desc: '', icon: FileEdit, bg: '#f9fafb', border: '#e5e7eb' },
  submitted: { label: 'Submitted', desc: 'Submitted and waiting to be reviewed', icon: Clock, bg: '#eff6ff', border: '#bfdbfe' },
  assigned: { label: 'Under Review', desc: 'Being reviewed by an officer', icon: Clock, bg: '#eff6ff', border: '#bfdbfe' },
  approved: { label: 'Approved', desc: 'Registration has been approved', icon: CheckCheck, bg: '#f0fdf4', border: '#bbf7d0' },
  rejected: { label: 'Rejected', desc: 'Registration was not approved — check remarks', icon: Ban, bg: '#fef2f2', border: '#fecaca' },
  pending: { label: 'Pending', desc: 'Waiting for further action', icon: Clock, bg: '#fffbeb', border: '#fde68a' },
  verified: { label: 'Verified', desc: 'Details have been verified', icon: CheckCheck, bg: '#faf5ff', border: '#e9d5ff' },
  deregistered: { label: 'Deregistered', desc: 'This farm has been removed from the registry', icon: Ban, bg: '#fff7ed', border: '#fed7aa' },
};

const ACTION_LABELS = {
  registration: 'Non Registered Farm',
  re_registration: 'Re-registration',
  de_registration: 'De-registration',
  update: 'Profile Update',
};

const FarmDetailHeader = ({ farm, canCreateAssessment }) => {
  const navigate = useNavigate();
  const p = farm.profile;
  const info = STATE_INFO[farm.state];
  const color = STATE_COLORS[farm.state] ?? '#6b7280';
  const actionLabel = ACTION_LABELS[farm.current_action] ?? farm.current_action?.replace(/_/g, ' ');
  const Icon = info?.icon ?? AlertCircle;

  return (
    <>
      <div className="bg-white rounded-xl p-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 hover:bg-forest-2 text-gray-500 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-ink truncate">
              {p?.farm_specification || farm.application_no || 'Farm Detail'}
            </h2>
            <p className="text-sm text-gray-400 mt-0.5 truncate">
              {farm.application_no} &middot; {FARM_TYPE_LABEL[farm.farm_type] ?? farm.farm_type}
            </p>
          </div>
        </div>
        {canCreateAssessment && (
          <Btn
            className="shrink-0 py-1 px-2.5 text-xs"
            onClick={() => navigate('/assessments/new', {
              state: {
                prefill_farm_id: farm.id,
                prefill_farm: {
                  farm_type: farm.farm_type,
                  farm_category: p?.farm_category,
                  farm_specification: p?.farm_specification,
                  owner_name: p?.owner_name,
                  cid_verified: p?.cid_verified,
                  location: farm.location,
                  registration_date: p?.registration_date,
                  latitude: farm.latitude,
                  longitude: farm.longitude,
                },
              },
            })}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Conduct Assessment</span>
          </Btn>
        )}
      </div>

      {info && (
        <div
          className="rounded-xl px-5 py-4 border flex flex-col sm:flex-row sm:items-center gap-3"
          style={{ background: info.bg, borderColor: info.border }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center" style={{ background: `${color}18` }}>
              <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm" style={{ color }}>
                {actionLabel && <span className="font-normal text-gray-500"> {actionLabel}</span>}
              </p>
              {info.desc && <p className="text-xs text-gray-500 mt-0.5">{info.desc}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FarmDetailHeader;
