import api from './axios';

export const ratingApi = {
  getMyRatings: () => api.get('/ratings/my').then((res) => res.data),
  createRating: (payload) => api.post('/ratings', payload).then((res) => res.data),
  updateRating: (id, payload) => api.patch(`/ratings/${id}`, payload).then((res) => res.data),
};
