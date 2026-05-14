const Router = {
  currentRoute: 'login',
  params: {},
  listeners: [],

  routes: {
    login: { component: 'LoginPage', title: '登录', requiresAuth: false },
    dashboard: { component: 'DashboardPage', title: '仪表盘', requiresAuth: true },
    rooms: { component: 'RoomsPage', title: '房态管理', requiresAuth: true },
    tickets: { component: 'TicketsPage', title: '报修工单', requiresAuth: true },
    maintenance: { component: 'MaintenancePage', title: '维修记录', requiresAuth: true },
    'spare-parts': { component: 'SparePartsPage', title: '备件管理', requiresAuth: true },
    evaluations: { component: 'EvaluationsPage', title: '服务评价', requiresAuth: true }
  },

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  },

  navigate(route, params = {}) {
    this.currentRoute = route;
    this.params = params;
    this.listeners.forEach(listener => listener(route, params));
  },

  getRoute() {
    return this.currentRoute;
  },

  getRouteInfo() {
    return this.routes[this.currentRoute] || this.routes.login;
  },

  getNavItems() {
    const items = [
      { route: 'dashboard', icon: '📊', label: '仪表盘' },
      { route: 'rooms', icon: '🛏️', label: '房态管理' },
      { route: 'tickets', icon: '📋', label: '报修工单' },
      { route: 'maintenance', icon: '🔧', label: '维修记录' },
      { route: 'spare-parts', icon: '📦', label: '备件管理' },
      { route: 'evaluations', icon: '⭐', label: '服务评价' }
    ];

    const user = Store.getUser();
    if (!user) return [];

    if (user.role === 'maintenance') {
      return items.filter(i => ['dashboard', 'tickets', 'maintenance'].includes(i.route));
    }

    if (user.role === 'frontdesk') {
      return items.filter(i => ['dashboard', 'rooms', 'tickets', 'evaluations'].includes(i.route));
    }

    if (user.role === 'housekeeping') {
      return items.filter(i => ['dashboard', 'rooms', 'tickets', 'evaluations'].includes(i.route));
    }

    return items;
  }
};
