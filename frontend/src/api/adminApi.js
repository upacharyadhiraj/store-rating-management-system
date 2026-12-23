import api from './axios';

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => res.data),
  getUsers: (params) => api.get('/admin/users', { params }).then((res) => res.data),
  getUserById: (id) => api.get(`/admin/users/${id}`).then((res) => res.data),
  createUser: (payload) => api.post('/admin/users', payload).then((res) => res.data),
  getStores: (params) => api.get('/admin/stores', { params }).then((res) => res.data),
  createStore: (payload) => api.post('/admin/stores', payload).then((res) => res.data),
  reassignStoreOwner: (storeId, ownerId) =>
    api.patch(`/admin/stores/${storeId}/owner`, { ownerId }).then((res) => res.data),
};
