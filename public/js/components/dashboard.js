let dashboardStats = null;
let dashboardOverdue = [];
let dashboardUrgent = [];

function DashboardPage() {
  if (!dashboardStats) {
    return '<div class="loading"><div class="spinner"></div></div>';
  }

  const { roomStats, ticketStats, lowStockCount } = dashboardStats;

  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">可用房间</span>
          <span class="stat-icon success">🛏️</span>
        </div>
        <div class="stat-value">${roomStats.clean}</div>
        <div class="stat-change positive">共 ${roomStats.total} 间房</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">在住房间</span>
          <span class="stat-icon primary">👥</span>
        </div>
        <div class="stat-value">${roomStats.occupied}</div>
        <div class="stat-change text-muted">入住率 ${roomStats.total > 0 ? Math.round(roomStats.occupied / roomStats.total * 100) : 0}%</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">待处理工单</span>
          <span class="stat-icon warning">📋</span>
        </div>
        <div class="stat-value">${ticketStats.active}</div>
        <div class="stat-change" style="color: var(--danger);">${ticketStats.overdue} 单超时</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">停用房</span>
          <span class="stat-icon danger">🔒</span>
        </div>
        <div class="stat-value">${roomStats.outOfService}</div>
        <div class="stat-change text-muted">${lowStockCount} 种备件库存不足</div>
      </div>
    </div>

    <div class="dashboard-sections">
      <div class="section-card">
        <div class="section-header">
          <h3 class="section-title">⏰ 超期工单</h3>
          <button class="btn btn-sm btn-outline" data-nav="tickets">查看全部</button>
        </div>
        <div class="section-body">
          ${renderTicketList(dashboardOverdue, '暂无超期工单')}
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <h3 class="section-title">🔥 紧急工单</h3>
          <button class="btn btn-sm btn-outline" data-nav="tickets">查看全部</button>
        </div>
        <div class="section-body">
          ${renderTicketList(dashboardUrgent, '暂无紧急工单')}
        </div>
      </div>
    </div>

    <div class="card" style="margin-top: 1.5rem;">
      <div class="card-header">
        <h3 class="card-title">📊 工单统计</h3>
      </div>
      <div class="card-body">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 1rem;">
          <div style="text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; font-weight: 700; color: var(--warning);">${ticketStats.pending}</div>
            <div class="text-sm text-muted">待派单</div>
          </div>
          <div style="text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${ticketStats.assigned}</div>
            <div class="text-sm text-muted">已派单</div>
          </div>
          <div style="text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; font-weight: 700; color: #7c3aed;">${ticketStats.inProgress}</div>
            <div class="text-sm text-muted">维修中</div>
          </div>
          <div style="text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; font-weight: 700; color: var(--success);">${ticketStats.completed}</div>
            <div class="text-sm text-muted">已完成</div>
          </div>
          <div style="text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; font-weight: 700; color: var(--gray-500);">${ticketStats.closed}</div>
            <div class="text-sm text-muted">已关闭</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderTicketList(tickets, emptyMsg) {
  if (!tickets || tickets.length === 0) {
    return `
      <div class="empty-state" style="padding: 2rem 1rem;">
        <div class="empty-icon" style="font-size: 2rem;">✅</div>
        <div class="empty-title" style="font-size: 1rem;">${emptyMsg}</div>
      </div>
    `;
  }

  return tickets.map(ticket => `
    <div class="list-item" data-ticket-id="${ticket.id}">
      <div class="list-item-header">
        <div class="list-item-title">
          ${ticket.isUrgent ? '<span class="badge badge-urgent" style="margin-right: 0.5rem;">紧急</span>' : ''}
          ${ticket.isOverdue ? '<span class="badge badge-overdue" style="margin-right: 0.5rem;">超时</span>' : ''}
          ${Utils.escapeHtml(ticket.title)}
        </div>
        <span class="badge ticket-${ticket.status}">${Utils.getStatusName(ticket.status)}</span>
      </div>
      <div class="list-item-meta">
        <span>${ticket.ticketNumber}</span>
        <span>${ticket.roomNumber}房</span>
        <span>${Utils.getRelativeTime(ticket.createdAt)}</span>
        ${ticket.assignedName ? `<span>维修: ${Utils.escapeHtml(ticket.assignedName)}</span>` : '<span>待派单</span>'}
      </div>
    </div>
  `).join('');
}

async function loadDashboardData() {
  try {
    const [statsResult, overdueResult, urgentResult] = await Promise.all([
      API.dashboard.getStats(),
      API.dashboard.getOverdue(),
      API.dashboard.getUrgent()
    ]);

    dashboardStats = statsResult.data;
    dashboardOverdue = overdueResult.data.slice(0, 5);
    dashboardUrgent = urgentResult.data.slice(0, 5);
    renderCurrentPage();
  } catch (error) {
    console.error('加载仪表盘数据失败:', error);
    showToast(error.message || '加载失败', 'error');
  }
}

function bindDashboardEvents() {
  const navButtons = document.querySelectorAll('[data-nav]');
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const route = btn.getAttribute('data-nav');
      Router.navigate(route);
    });
  });

  const ticketItems = document.querySelectorAll('[data-ticket-id]');
  ticketItems.forEach(item => {
    item.addEventListener('click', () => {
      const ticketId = item.getAttribute('data-ticket-id');
      Router.navigate('tickets', { id: ticketId });
    });
  });
}
