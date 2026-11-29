import axiosClient from './axiosClient';

export const inviteApi = {
  getTripInvitations: (tripId) =>
    axiosClient.get(`/trips/${tripId}/invitations`).then((r) => r.data),
  create: (tripId, payload) =>
    axiosClient.post(`/trips/${tripId}/invitations`, payload).then((r) => r.data),
  revoke: (tripId, inviteId) =>
    axiosClient.delete(`/trips/${tripId}/invitations/${inviteId}`).then((r) => r.data),
  getMine: () => axiosClient.get('/invitations/mine').then((r) => r.data),
  preview: (token) => axiosClient.get(`/invitations/preview/${token}`).then((r) => r.data),
  accept: (token) => axiosClient.post(`/invitations/accept/${token}`).then((r) => r.data),
  joinByCode: (inviteCode) =>
    axiosClient.post('/invitations/join-code', { inviteCode }).then((r) => r.data),
};

