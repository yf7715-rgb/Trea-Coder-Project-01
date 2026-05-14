function renderLayout(content) {
  const user = Store.getUser();
  const navItems = Router.getNavItems();
  const currentRoute = Router.getRoute();
  const routeInfo = Router.getRouteInfo();

  return `
    <div class="app-container">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-brand">
            <span>🏨</span>
            <span>酒店客房管理</span>
          </div>
        </div>
        <nav class="sidebar-nav">
          ${navItems.map(item => `
            <div class="nav-item ${currentRoute === item.route ? 'active' : ''}" data-nav="${item.route}">
              <span>${item.icon}</span>
              <span>${item.label}</span>
            </div>
          `).join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="user-info">
            <div class="user-avatar">${user ? user.name.charAt(0) : '?'}</div>
            <div class="user-details">
              <div class="user-name">${user ? Utils.escapeHtml(user.name) : '未登录'}</div>
              <div class="user-role">${user ? Utils.getRoleName(user.role) : ''}</div>
            </div>
            <button class="logout-btn" id="logout-btn" title="退出登录">
              ⏻
            </button>
          </div>
        </div>
      </aside>
      <main class="main-content">
        <header class="topbar">
          <div class="topbar-left">
            <button class="menu-toggle" id="menu-toggle">☰</button>
            <h1 class="page-title">${routeInfo.title}</h1>
          </div>
        </header>
        <div class="page-content" id="page-content">
          ${content}
        </div>
      </main>
    </div>
  `;
}

function bindLayoutEvents() {
  const navItems = document.querySelectorAll('[data-nav]');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const route = item.getAttribute('data-nav');
      Router.navigate(route);
    });
  });

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await API.auth.logout();
      } catch (e) {}
      Store.clearUser();
      Router.navigate('login');
      showToast('已退出登录', 'info');
    });
  }

  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
}
