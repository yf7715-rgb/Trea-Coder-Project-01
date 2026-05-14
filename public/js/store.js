const Store = {
  state: {
    user: null,
    rooms: [],
    tickets: [],
    maintenance: [],
    spareParts: [],
    evaluations: [],
    stats: null,
    loading: false,
    error: null
  },

  listeners: [],

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  },

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  },

  setState(updates) {
    this.state = { ...this.state, ...updates };
    this.notify();
  },

  setUser(user) {
    this.state.user = user;
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
    this.notify();
  },

  clearUser() {
    this.setUser(null);
  },

  getUser() {
    if (!this.state.user) {
      const stored = localStorage.getItem('user');
      if (stored) {
        try {
          this.state.user = JSON.parse(stored);
        } catch (e) {
          this.state.user = null;
        }
      }
    }
    return this.state.user;
  },

  hasRole(roles) {
    const user = this.getUser();
    if (!user) return false;
    return roles.includes(user.role);
  },

  isManager() {
    return this.hasRole(['manager']);
  },

  isFrontdesk() {
    return this.hasRole(['frontdesk']);
  },

  isHousekeeping() {
    return this.hasRole(['housekeeping']);
  },

  isMaintenance() {
    return this.hasRole(['maintenance']);
  },

  canCreateTicket() {
    return this.hasRole(['manager', 'frontdesk', 'housekeeping']);
  },

  canAssignTicket() {
    return this.hasRole(['manager', 'housekeeping']);
  },

  canManageOutOfService() {
    return this.hasRole(['manager', 'frontdesk']);
  },

  canEvaluate() {
    return this.hasRole(['manager', 'frontdesk', 'housekeeping']);
  },

  canManageSpareParts() {
    return this.hasRole(['manager']);
  }
};
