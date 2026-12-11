import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { notificationList, markAllNotificationsRead, markNotificationRead } from '../../../services/notificationServices';
import { groupByDate } from './notificationsUtils';
import { NOTIFICATIONS_PAGE_LIMIT } from './notificationConstants';
import NotificationCard from './components/NotificationCard';
import NotificationFilterTabs from './components/NotificationFilterTabs';

const paramsForFilter = (filter) => {
  if (filter === 'unread') return { is_read: false };
  if (filter === 'all') return {};
  return { event_type: filter };
};

const Notifications = () => {
  const [activeFilter, setActiveFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchPage = useCallback(async (pageToLoad, filter, append) => {
    append ? setLoadingMore(true) : setLoading(true);
    try {
      const res = await notificationList({
        page: pageToLoad,
        limit: NOTIFICATIONS_PAGE_LIMIT,
        ...paramsForFilter(filter),
      });
      setItems(prev => (append ? [...prev, ...(res.data?.items ?? [])] : res.data?.items ?? []));
      setTotal(res.data?.total ?? 0);
      setUnreadCount(res.data?.unread_count ?? 0);
    } catch { /* ApiUtils already showed the error. */ } finally {
      append ? setLoadingMore(false) : setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    fetchPage(1, activeFilter, false);
  }, [activeFilter, fetchPage]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPage(nextPage, activeFilter, true);
  };

  const markRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* ApiUtils already showed the error. */ }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch { /* ApiUtils already showed the error. */ }
  };

  const grouped = groupByDate(items);
  const hasMore = items.length < total;

  let content;
  if (loading) {
    content = (
      <div className="flex justify-center py-14">
        <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
      </div>
    );
  } else if (items.length === 0) {
    content = (
      <div className="bg-white rounded-xl p-14 text-center">
        <Bell className="w-10 h-10 text-gray-200 mx-auto mb-3" />
        <p className="text-gray-400 text-sm font-medium">No notifications here</p>
      </div>
    );
  } else {
    content = (
      <>
        <div className="space-y-4">
          {Object.entries(grouped).map(([dateLabel, dateItems]) => (
            <div key={dateLabel} className="space-y-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">{dateLabel}</p>
              <AnimatePresence mode="popLayout">
                {dateItems.map(n => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    onRead={markRead}
                  />
                ))}
              </AnimatePresence>
            </div>
          ))}
        </div>
        {hasMore && (
          <div className="flex justify-center pt-2">
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-forest-2 border border-forest-2/30 rounded-lg hover:bg-forest-2/5 transition disabled:opacity-50"
            >
              {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Load more
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1400px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-2/10">
              <Bell className="w-5 h-5 text-forest-2" />
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-ink">Notifications</h2>
              <p className="text-sm text-gray-400 mt-0.5">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex shrink-0 items-center gap-1.5 px-3 py-2 text-sm font-semibold text-forest-2 border border-forest-2/30 rounded-lg hover:bg-forest-2/5 transition"
            >
              <CheckCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Mark all as read</span>
              <span className="sm:hidden">Mark all</span>
            </button>
          )}
        </div>

        <NotificationFilterTabs activeFilter={activeFilter} onFilterChange={setActiveFilter} unreadCount={unreadCount} />

        {content}
      </motion.div>
    </div>
  );
};

export default Notifications;
