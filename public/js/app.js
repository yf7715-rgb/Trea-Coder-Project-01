const pageLoaders = {
  dashboard: loadDashboardData,
  rooms: loadRoomsData,
  tickets: loadTicketsData,
  maintenance: loadMaintenanceData,
  'spare-parts': loadSparePartsData,
  evaluations: loadEvaluationsData
};

const pageBinders = {
  login: bindLoginEvents,
  dashboard: bindDashboardEvents,
  rooms: bindRoomsEvents,
  tickets: bindTicketsEvents,
  maintenance: bindMaintenanceEvents,
  'spare-parts': bindSparePartsEvents,
  evaluations: bindEvaluationsEvents
};

const pageComponents = {
  login: LoginPage,
  dashboard: DashboardPage,
  rooms: RoomsPage,
  tickets: TicketsPage,
  maintenance: MaintenancePage,
  'spare-parts': SparePartsPage,
  evaluations: EvaluationsPage
};

function getPageComponent() {
  const route = Router.getRoute();
  return pageComponents[route] || LoginPage;
}

function renderCurrentPage() {
  const app = document.getElementById('app');
  const route = Router.getRoute();
  const routeInfo = Router.getRouteInfo();
  const user = Store.getUser();

  if (routeInfo.requiresAuth && !user) {
    Router.navigate('login');
    return;
  }

  if (route === 'login' && user) {
    Router.navigate('dashboard');
    return;
  }

  const Component = getPageComponent();
  const content = Component();

  if (route === 'login') {
    app.innerHTML = content;
  } else {
    app.innerHTML = renderLayout(content);
  }

  bindPageEvents();
}

function bindPageEvents() {
  const route = Router.getRoute();
  
  if (route !== 'login') {
    bindLayoutEvents();
  }

  const binder = pageBinders[route];
  if (typeof binder === 'function') {
    binder();
  }
}

async function loadPageData() {
  const route = Router.getRoute();
  const loader = pageLoaders[route];
  
  if (typeof loader === 'function') {
    await loader();
  }
}

function handleRouteChange(route, params) {
  const user = Store.getUser();
  const routeInfo = Router.getRouteInfo();
  
  if (routeInfo.requiresAuth && !user) {
    return;
  }
  
  renderCurrentPage();
  loadPageData();
}

function initApp() {
  const user = Store.getUser();
  const token = API.getAuthToken();
  
  Router.subscribe(handleRouteChange);

  if (user && token) {
    Router.navigate('dashboard');
  } else {
    Store.clearUser();
    API.setAuthToken(null);
    Router.navigate('login');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
