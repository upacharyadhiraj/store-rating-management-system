import api from './axios';

export const storeApi = {
  getStores: (params) => api.get('/stores', { params }).then((res) => res.data),
  getStoreById: (id) => api.get(`/stores/${id}`).then((res) => res.data),
};
