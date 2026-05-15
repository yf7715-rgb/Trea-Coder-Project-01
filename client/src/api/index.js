import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  getCurrentUser: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout')
};

export const systemApi = {
  getLoginConfig: () => api.get('/system/login-config'),
  getUserMenu: () => api.get('/system/menu'),
  getSystemConfig: () => api.get('/system/config')
};

export const vaccineApi = {
  getAll: (params) => api.get('/vaccines', { params }),
  getById: (id) => api.get(`/vaccines/${id}`),
  create: (data) => api.post('/vaccines', data),
  update: (id, data) => api.put(`/vaccines/${id}`, data)
}

export const batchApi = {
  getAll: (params) => api.get('/batches', { params }),
  getById: (id) => api.get(`/batches/${id}`),
  create: (data) => api.post('/batches', data),
  getExpiryWarning: () => api.get('/batches/expiry-warning')
}

export const appointmentApi = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post('/appointments', data),
  cancel: (id) => api.post(`/appointments/${id}/cancel`)
}

export const inoculationApi = {
  getAll: (params) => api.get('/inoculations', { params }),
  getStatistics: () => api.get('/inoculations/statistics'),
  create: (data) => api.post('/inoculations', data)
}

export const damageApi = {
  getAll: (params) => api.get('/damages', { params }),
  create: (data) => api.post('/damages', data)
}

export const transferApi = {
  getAll: (params) => api.get('/transfers', { params }),
  create: (data) => api.post('/transfers', data),
  approve: (id, data) => api.post(`/transfers/${id}/approve`, data)
}

export const coldChainApi = {
  getAll: (params) => api.get('/cold-chain', { params }),
  getByBatch: (batchId) => api.get(`/cold-chain/batch/${batchId}`),
  create: (data) => api.post('/cold-chain', data)
}

export default api
