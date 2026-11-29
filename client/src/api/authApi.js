import axiosClient from './axiosClient';

export const authApi = {
  signup: (payload) => axiosClient.post('/auth/signup', payload).then((r) => r.data),
  login: (payload) => axiosClient.post('/auth/login', payload).then((r) => r.data),
  getMe: () => axiosClient.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => axiosClient.put('/auth/profile', payload).then((r) => r.data),
  forgotPassword: (email) =>
    axiosClient.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) =>
    axiosClient.post('/auth/reset-password', payload).then((r) => r.data),
};

