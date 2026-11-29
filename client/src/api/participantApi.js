import axiosClient from './axiosClient';

export const participantApi = {
  getAll: (tripId) =>
    axiosClient.get(`/trips/${tripId}/participants`).then((r) => r.data),
  add: (tripId, payload) =>
    axiosClient.post(`/trips/${tripId}/participants`, payload).then((r) => r.data),
  update: (tripId, participantId, payload) =>
    axiosClient
      .put(`/trips/${tripId}/participants/${participantId}`, payload)
      .then((r) => r.data),
  remove: (tripId, participantId) =>
    axiosClient
      .delete(`/trips/${tripId}/participants/${participantId}`)
      .then((r) => r.data),
  restore: (tripId, participantId) =>
    axiosClient
      .post(`/trips/${tripId}/participants/${participantId}/restore`)
      .then((r) => r.data),
  getSummary: (tripId, participantId) =>
    axiosClient
      .get(`/trips/${tripId}/participants/${participantId}/summary`)
      .then((r) => r.data),
};

