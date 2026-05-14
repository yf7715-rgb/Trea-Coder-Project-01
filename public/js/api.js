const API = {
  _isHandling401: false,

  getAuthToken() {
    return localStorage.getItem('authToken');
  },

  setAuthToken(token) {
    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }
  },

  async request(url, options = {}) {
    const token = API.getAuthToken();
    
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
      credentials: options.credentials || 'same-origin'
    };

    if (config.body && typeof config.body !== 'string') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (response.status === 401) {
        if (!API._isHandling401) {
          API._isHandling401 = true;
          API.setAuthToken(null);
          Store.clearUser();
          if (Router.getRoute() !== 'login') {
            Router.navigate('login');
          }
          setTimeout(() => {
            API._isHandling401 = false;
          }, 500);
        }
        throw new Error('登录已过期，请重新登录');
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || '请求失败');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  auth: {
    async login(username, password) {
      const result = await API.request('/api/auth/login', {
        method: 'POST',
        body: { username, password }
      });
      
      if (result.data && result.data.token) {
        API.setAuthToken(result.data.token);
      }
      
      if (result.data && result.data.user) {
        result.data = result.data.user;
      }
      
      return result;
    },
    async logout() {
      const result = await API.request('/api/auth/logout', { method: 'POST' });
      API.setAuthToken(null);
      return result;
    },
    async getMe() {
      return API.request('/api/auth/me');
    }
  },

  users: {
    async getAll() {
      return API.request('/api/users');
    },
    async getMaintenance() {
      return API.request('/api/users/maintenance');
    }
  },

  rooms: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request('/api/rooms' + (query ? `?${query}` : ''));
    },
    async getById(id) {
      return API.request(`/api/rooms/${id}`);
    },
    async updateStatus(id, status, reason) {
      return API.request(`/api/rooms/${id}/status`, {
        method: 'PUT',
        body: { status, reason }
      });
    },
    async setOutOfService(id, isOutOfService, reason) {
      return API.request(`/api/rooms/${id}/out-of-service`, {
        method: 'PUT',
        body: { isOutOfService, reason }
      });
    }
  },

  tickets: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request('/api/tickets' + (query ? `?${query}` : ''));
    },
    async getById(id) {
      return API.request(`/api/tickets/${id}`);
    },
    async create(data) {
      return API.request('/api/tickets', {
        method: 'POST',
        body: data
      });
    },
    async assign(id, assignedTo, estimatedTime) {
      return API.request(`/api/tickets/${id}/assign`, {
        method: 'PUT',
        body: { assignedTo, estimatedTime }
      });
    },
    async start(id) {
      return API.request(`/api/tickets/${id}/start`, {
        method: 'PUT'
      });
    },
    async complete(id, data) {
      return API.request(`/api/tickets/${id}/complete`, {
        method: 'PUT',
        body: data
      });
    },
    async close(id) {
      return API.request(`/api/tickets/${id}/close`, {
        method: 'PUT'
      });
    },
    async inspectPass(id, comment, restoreOutOfService) {
      return API.request(`/api/tickets/${id}/inspect/pass`, {
        method: 'POST',
        body: { comment, restoreOutOfService }
      });
    },
    async inspectFail(id, comment) {
      return API.request(`/api/tickets/${id}/inspect/fail`, {
        method: 'POST',
        body: { comment }
      });
    },
    async addComment(id, content) {
      return API.request(`/api/tickets/${id}/comments`, {
        method: 'POST',
        body: { content }
      });
    }
  },

  inspections: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request('/api/inspections' + (query ? `?${query}` : ''));
    }
  },

  maintenance: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request('/api/maintenance' + (query ? `?${query}` : ''));
    },
    async getById(id) {
      return API.request(`/api/maintenance/${id}`);
    }
  },

  spareParts: {
    async getAll(params = {}) {
      const query = new URLSearchParams(params).toString();
      return API.request('/api/spare-parts' + (query ? `?${query}` : ''));
    },
    async getById(id) {
      return API.request(`/api/spare-parts/${id}`);
    },
    async create(data) {
      return API.request('/api/spare-parts', {
        method: 'POST',
        body: data
      });
    },
    async adjustStock(id, quantity, reason) {
      return API.request(`/api/spare-parts/${id}/stock`, {
        method: 'PUT',
        body: { quantity, reason }
      });
    }
  },

  evaluations: {
    async getAll() {
      return API.request('/api/evaluations');
    },
    async create(data) {
      return API.request('/api/evaluations', {
        method: 'POST',
        body: data
      });
    }
  },

  dashboard: {
    async getStats() {
      return API.request('/api/dashboard/stats');
    },
    async getOverdue() {
      return API.request('/api/dashboard/overdue');
    },
    async getUrgent() {
      return API.request('/api/dashboard/urgent');
    }
  }
};
