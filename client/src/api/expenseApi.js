import axiosClient from './axiosClient';

export const expenseApi = {
  getAll: (tripId, params = {}) =>
    axiosClient.get(`/trips/${tripId}/expenses`, { params }).then((r) => r.data),
  create: (tripId, payload) =>
    axiosClient.post(`/trips/${tripId}/expenses`, payload).then((r) => r.data),
  update: (tripId, expenseId, payload) =>
    axiosClient.put(`/trips/${tripId}/expenses/${expenseId}`, payload).then((r) => r.data),
  remove: (tripId, expenseId) =>
    axiosClient.delete(`/trips/${tripId}/expenses/${expenseId}`).then((r) => r.data),
  uploadReceipt: (tripId, file) => {
    const formData = new FormData();
    formData.append('receipt', file);
    return axiosClient
      .post(`/trips/${tripId}/expenses/receipt`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};

