import { forwardRef } from 'react';
import { motion } from 'motion/react';
import { CheckCheck, ExternalLink, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EVENT_TYPE_META } from '../notificationConstants';
import { fmtTime } from '../notificationsUtils';

const NotificationCard = forwardRef(({ notification: n, onRead }, ref) => {
  const navigate = useNavigate();
  const meta = EVENT_TYPE_META[n.event_type] ?? { label: n.event_type, color: '#6b7280', bg: '#f9fafb' };
  const Icon = meta.icon ?? ShieldAlert;

  const handleClick = () => {
    if (!n.is_read) onRead(n.id);
    if (n.assessment_id) navigate(`/assessments/${n.assessment_id}`);
  };

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.2 }}
      className={`group relative flex gap-4 p-4 rounded-xl border transition-all cursor-pointer ${n.is_read
          ? 'bg-white border-gray-100 hover:border-gray-200 hover:shadow-sm'
          : 'bg-blue-50/40 border-blue-100 hover:border-blue-200 hover:shadow-sm'
        }`}
      onClick={handleClick}
    >
      {!n.is_read && (
        <span className="absolute top-4 right-4 w-2 h-2 rounded-full bg-blue-500 shrink-0" />
      )}

      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl mt-0.5"
        style={{ background: meta.bg, color: meta.color }}
      >
        <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
      </div>

      <div className="flex-1 min-w-0 pr-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-sm font-semibold leading-snug text-ink">{n.title}</p>
          <span className="text-xs text-gray-400 shrink-0 mt-0.5">{fmtTime(n.created_at)}</span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{n.body}</p>
        {n.assessment_id && (
          <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold" style={{ color: meta.color }}>
            <ExternalLink className="w-3 h-3" />View Assessment
          </span>
        )}
      </div>

      {!n.is_read && (
        <div className="absolute top-3 right-3 hidden group-hover:flex items-center gap-1">
          <button
            title="Mark as read"
            aria-label="Mark as read"
            onClick={e => { e.stopPropagation(); onRead(n.id); }}
            className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-400 hover:text-forest-2 hover:border-forest-2/30 transition"
          >
            <CheckCheck className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
});

NotificationCard.displayName = 'NotificationCard';

export default NotificationCard;
