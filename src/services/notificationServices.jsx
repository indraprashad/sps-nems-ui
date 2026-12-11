import baseApi from '../utils/ApiUtils';

export const notificationList = async (params) => {
  const response = await baseApi('/notifications', 'GET', params, null);
  return response.data;
};

export const getUnreadCount = async () => {
  const response = await baseApi('/notifications/unread-count', 'GET', null, null);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await baseApi('/notifications/mark-all-read', 'POST', null, null);
  return response.data;
};

export const markNotificationRead = async (notificationId) => {
  const response = await baseApi(`/notifications/${notificationId}/read`, 'PATCH', null, null);
  return response.data;
};
