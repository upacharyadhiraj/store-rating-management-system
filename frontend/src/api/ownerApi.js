import api from './axios';

export const ownerApi = {
  getDashboard: () => api.get('/owner/dashboard').then((res) => res.data),
  getStores: (params) => api.get('/owner/stores', { params }).then((res) => res.data),
  getRatings: (params) => api.get('/owner/ratings', { params }).then((res) => res.data),
};
