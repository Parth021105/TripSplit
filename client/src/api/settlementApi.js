import axiosClient from './axiosClient';

export const settlementApi = {
  getOverview: (tripId) =>
    axiosClient.get(`/trips/${tripId}/settlements`).then((r) => r.data),
  create: (tripId, payload) =>
    axiosClient.post(`/trips/${tripId}/settlements`, payload).then((r) => r.data),
  updateStatus: (tripId, settlementId, payload) =>
    axiosClient
      .patch(`/trips/${tripId}/settlements/${settlementId}/status`, payload)
      .then((r) => r.data),
  sendReminder: (tripId, payload) =>
    axiosClient.post(`/trips/${tripId}/settlements/remind`, payload).then((r) => r.data),
  remove: (tripId, settlementId) =>
    axiosClient.delete(`/trips/${tripId}/settlements/${settlementId}`).then((r) => r.data),
};

