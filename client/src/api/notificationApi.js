import axiosClient from './axiosClient';

export const notificationApi = {
  getAll: () => axiosClient.get('/notifications').then((r) => r.data),
  markRead: (notificationId) =>
    axiosClient.patch(`/notifications/${notificationId}/read`).then((r) => r.data),
  markAllRead: () => axiosClient.patch('/notifications/read-all').then((r) => r.data),
};

