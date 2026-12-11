import { motion } from 'motion/react';
import { FILTERS } from '../notificationConstants';

const NotificationFilterTabs = ({ activeFilter, onFilterChange, unreadCount }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="flex gap-1 p-2 bg-gray-50/80 overflow-x-auto">
      {FILTERS.map(f => {
        const active = activeFilter === f.id;
        const count = f.id === 'unread' ? unreadCount : null;
        return (
          <motion.button
            key={f.id}
            whileTap={{ scale: 0.97 }}
            onClick={() => onFilterChange(f.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200 ${active
                ? 'bg-white text-forest-2 shadow-sm border border-gray-100'
                : 'text-gray-400 hover:text-gray-600 hover:bg-white/60'
              }`}
          >
            {f.label}
            {count > 0 && (
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${active ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                {count}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  </div>
);

export default NotificationFilterTabs;
