import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.response.use(
  (response) => {
    if (response.data && !response.data.success) {
      return Promise.reject(new Error(response.data.message || '请求失败'));
    }
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.message || error.message || '网络错误，请稍后重试';
    return Promise.reject(new Error(message));
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
};

export const memberApi = {
  list: (params) => api.get('/members', { params }),
  get: (id) => api.get(`/members/${id}`),
  create: (data) => api.post('/members', data),
  update: (id, data) => api.put(`/members/${id}`, data),
  delete: (id) => api.delete(`/members/${id}`),
  updateTags: (id, tagIds) => api.post(`/members/${id}/tags`, { tagIds }),
};

export const tagApi = {
  list: () => api.get('/tags'),
  create: (data) => api.post('/tags', data),
  update: (id, data) => api.put(`/tags/${id}`, data),
  delete: (id) => api.delete(`/tags/${id}`),
};

export const eventApi = {
  list: (params) => api.get('/events', { params }),
  get: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  updateStatus: (id, status) => api.post(`/events/${id}/status`, { status }),
  updateBooks: (id, bookIds) => api.post(`/events/${id}/books`, { bookIds }),
};

export const registrationApi = {
  list: (params) => api.get('/registrations', { params }),
  create: (data) => api.post('/registrations', data),
  checkin: (id) => api.post(`/registrations/${id}/checkin`),
  cancel: (id, reason) => api.post(`/registrations/${id}/cancel`, { reason }),
  transfer: (id, newMemberId) => api.post(`/registrations/${id}/transfer`, { newMemberId }),
  delete: (id) => api.delete(`/registrations/${id}`),
};

export const feedbackApi = {
  list: (params) => api.get('/feedback', { params }),
  create: (data) => api.post('/feedback', data),
  delete: (id) => api.delete(`/feedback/${id}`),
};

export const bookApi = {
  list: (params) => api.get('/books', { params }),
  get: (id) => api.get(`/books/${id}`),
  create: (data) => api.post('/books', data),
  update: (id, data) => api.put(`/books/${id}`, data),
  delete: (id) => api.delete(`/books/${id}`),
};

export const purchaseApi = {
  list: (params) => api.get('/purchases', { params }),
  create: (data) => api.post('/purchases', data),
  get: (id) => api.get(`/purchases/${id}`),
};

export const statsApi = {
  dashboard: () => api.get('/stats/dashboard'),
};

export default api;
