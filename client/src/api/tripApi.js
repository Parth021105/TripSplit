import axiosClient from './axiosClient';

export const tripApi = {
  getTrips: (params = {}) =>
    axiosClient.get('/trips', { params }).then((r) => r.data),
  getTripById: (tripId) =>
    axiosClient.get(`/trips/${tripId}`).then((r) => r.data),
  createTrip: (payload) =>
    axiosClient.post('/trips', payload).then((r) => r.data),
  updateTrip: (tripId, payload) =>
    axiosClient.put(`/trips/${tripId}`, payload).then((r) => r.data),
  toggleArchiveTrip: (tripId, isArchived) =>
    axiosClient.patch(`/trips/${tripId}/archive`, { isArchived }).then((r) => r.data),
  deleteTrip: (tripId) =>
    axiosClient.delete(`/trips/${tripId}`).then((r) => r.data),
};

