let ticketsData = [];
let ticketsFilter = { status: '', category: '', priority: '', assignedTo: '' };
let selectedTicket = null;
let engineersList = [];
let sparePartsList = [];

function TicketsPage() {
  return `
    <div class="filters-bar">
      <div class="filter-group">
        <label class="text-sm text-muted">状态：</label>
        <select class="filter-select" id="ticket-status-filter">
          <option value="">全部</option>
          <option value="pending">待派单</option>
          <option value="assigned">已派单</option>
          <option value="in_progress">维修中</option>
          <option value="completed">已完成</option>
          <option value="closed">已关闭</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="text-sm text-muted">类别：</label>
        <select class="filter-select" id="ticket-category-filter">
          <option value="">全部</option>
          <option value="plumbing">水电维修</option>
          <option value="hvac">空调系统</option>
          <option value="electric">电器设备</option>
          <option value="furniture">家具设备</option>
          <option value="security">门锁安防</option>
          <option value="other">其他</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="text-sm text-muted">优先级：</label>
        <select class="filter-select" id="ticket-priority-filter">
          <option value="">全部</option>
          <option value="urgent">紧急</option>
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>
      ${Store.canCreateTicket() ? `
        <button class="btn btn-primary" id="create-ticket-btn" style="margin-left: auto;">
          ➕ 新建工单
        </button>
      ` : ''}
    </div>

    <div class="card">
      <div class="card-body" style="padding: 0;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>工单编号</th>
                <th>房间</th>
                <th>标题</th>
                <th>类别</th>
                <th>优先级</th>
                <th>状态</th>
                <th>维修人员</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="tickets-table-body">
              ${renderTicketsTable()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderTicketsTable() {
  let tickets = [...ticketsData];

  if (ticketsFilter.status) {
    tickets = tickets.filter(t => t.status === ticketsFilter.status);
  }
  if (ticketsFilter.category) {
    tickets = tickets.filter(t => t.category === ticketsFilter.category);
  }
  if (ticketsFilter.priority) {
    tickets = tickets.filter(t => t.priority === ticketsFilter.priority);
  }

  if (tickets.length === 0) {
    return `
      <tr>
        <td colspan="9">
          <div class="empty-state" style="padding: 2rem 1rem;">
            <div class="empty-icon" style="font-size: 2rem;">📋</div>
            <div class="empty-title" style="font-size: 1rem;">暂无工单</div>
            <div class="empty-description">${Store.canCreateTicket() ? '点击右上角按钮创建新工单' : '等待分配新的维修任务'}</div>
          </div>
        </td>
      </tr>
    `;
  }

  return tickets.map(ticket => `
    <tr class="table-row-clickable" data-ticket-row-id="${ticket.id}">
      <td>
        <div style="font-weight: 500;">${ticket.ticketNumber}</div>
        ${ticket.isOverdue ? '<span class="badge badge-overdue" style="margin-top: 0.25rem;">超时</span>' : ''}
      </td>
      <td>${ticket.roomNumber}房</td>
      <td>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          ${ticket.isUrgent ? '<span class="badge badge-urgent">紧急</span>' : ''}
          ${Utils.escapeHtml(ticket.title)}
        </div>
      </td>
      <td><span class="badge priority-${ticket.priority}">${ticket.categoryName}</span></td>
      <td><span class="badge priority-${ticket.priority}">${Utils.getPriorityName(ticket.priority)}</span></td>
      <td><span class="badge ticket-${ticket.status}">${Utils.getStatusName(ticket.status)}</span></td>
      <td>${ticket.assignedName ? Utils.escapeHtml(ticket.assignedName) : '<span class="text-muted">待派单</span>'}</td>
      <td class="text-sm text-muted">${Utils.formatDateShort(ticket.createdAt)}</td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-sm btn-outline" data-view-ticket="${ticket.id}">查看</button>
          ${ticket.status === 'pending' && Store.canAssignTicket() ? `
            <button class="btn btn-sm btn-primary" data-assign-ticket="${ticket.id}">派单</button>
          ` : ''}
          ${ticket.status === 'assigned' && Store.isMaintenance() && ticket.assignedTo === Store.getUser()?.id ? `
            <button class="btn btn-sm btn-success" data-start-ticket="${ticket.id}">开始</button>
          ` : ''}
          ${ticket.status === 'in_progress' && Store.isMaintenance() && ticket.assignedTo === Store.getUser()?.id ? `
            <button class="btn btn-sm btn-success" data-complete-ticket="${ticket.id}">完成</button>
          ` : ''}
          ${ticket.status === 'completed' && Store.canAssignTicket() ? `
            <button class="btn btn-sm btn-success" data-inspect-pass-ticket="${ticket.id}">复查通过</button>
            <button class="btn btn-sm btn-danger" data-inspect-fail-ticket="${ticket.id}">复查失败</button>
          ` : ''}
          ${ticket.status === 'completed' && Store.canEvaluate() ? `
            <button class="btn btn-sm btn-warning" data-evaluate-ticket="${ticket.id}">评价</button>
          ` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

async function loadTicketsData() {
  try {
    const params = {};
    if (Store.isMaintenance()) {
      params.assignedTo = Store.getUser().id;
    }
    const result = await API.tickets.getAll(params);
    ticketsData = result.data;
    renderCurrentPage();
  } catch (error) {
    console.error('加载工单数据失败:', error);
    showToast(error.message || '加载失败', 'error');
  }
}

async function loadEngineers() {
  try {
    const result = await API.users.getMaintenance();
    engineersList = result.data;
  } catch (error) {
    console.error('加载维修人员失败:', error);
  }
}

async function loadSpareParts() {
  try {
    const result = await API.spareParts.getAll();
    sparePartsList = result.data;
  } catch (error) {
    console.error('加载备件失败:', error);
  }
}

function bindTicketsEvents() {
  const statusFilter = document.getElementById('ticket-status-filter');
  const categoryFilter = document.getElementById('ticket-category-filter');
  const priorityFilter = document.getElementById('ticket-priority-filter');

  if (statusFilter) {
    statusFilter.value = ticketsFilter.status;
    statusFilter.addEventListener('change', () => {
      ticketsFilter.status = statusFilter.value;
      refreshTicketsTable();
    });
  }

  if (categoryFilter) {
    categoryFilter.value = ticketsFilter.category;
    categoryFilter.addEventListener('change', () => {
      ticketsFilter.category = categoryFilter.value;
      refreshTicketsTable();
    });
  }

  if (priorityFilter) {
    priorityFilter.value = ticketsFilter.priority;
    priorityFilter.addEventListener('change', () => {
      ticketsFilter.priority = priorityFilter.value;
      refreshTicketsTable();
    });
  }

  const createBtn = document.getElementById('create-ticket-btn');
  if (createBtn) {
    createBtn.addEventListener('click', () => {
      openCreateTicketModal();
    });
  }

  document.querySelectorAll('[data-view-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-view-ticket');
      await openTicketDetail(ticketId);
    });
  });

  document.querySelectorAll('[data-assign-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-assign-ticket');
      openAssignTicketModal(ticketId);
    });
  });

  document.querySelectorAll('[data-start-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-start-ticket');
      try {
        await API.tickets.start(ticketId);
        showToast('已开始维修', 'success');
        await loadTicketsData();
        refreshTicketsTable();
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-complete-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-complete-ticket');
      openCompleteTicketModal(ticketId);
    });
  });

  document.querySelectorAll('[data-inspect-pass-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-inspect-pass-ticket');
      const ticket = ticketsData.find(t => t.id === ticketId);
      const room = roomsData.find(r => r.id === ticket?.roomId);
      
      if (room?.isOutOfService) {
        openInspectPassModal(ticketId);
      } else {
        try {
          await API.tickets.inspectPass(ticketId, '', false);
          showToast('复查通过，房间已更新为干净状态', 'success');
          await Promise.all([loadTicketsData(), loadRoomsData()]);
          refreshTicketsTable();
        } catch (error) {
          showToast(error.message, 'error');
        }
      }
    });
  });

  document.querySelectorAll('[data-inspect-fail-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-inspect-fail-ticket');
      openInspectFailModal(ticketId);
    });
  });

  document.querySelectorAll('[data-evaluate-ticket]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const ticketId = btn.getAttribute('data-evaluate-ticket');
      openEvaluateModal(ticketId);
    });
  });

  document.querySelectorAll('[data-ticket-row-id]').forEach(row => {
    row.addEventListener('click', async () => {
      const ticketId = row.getAttribute('data-ticket-row-id');
      await openTicketDetail(ticketId);
    });
  });
}

function refreshTicketsTable() {
  const tbody = document.getElementById('tickets-table-body');
  if (tbody) {
    tbody.innerHTML = renderTicketsTable();
    bindTicketsEvents();
  }
}

async function openTicketDetail(ticketId) {
  try {
    const result = await API.tickets.getById(ticketId);
    selectedTicket = result.data;
    renderTicketDetailPanel();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function renderTicketDetailPanel() {
  const { ticket, maintenance, evaluation, room, inspections } = selectedTicket;

  const content = `
    <div class="modal-overlay" style="display: flex; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 300;">
      <div class="detail-panel open" style="position: fixed; top: 0; right: 0; width: 100%; max-width: 500px; height: 100vh; background: white; z-index: 301; transform: translateX(0); display: flex; flex-direction: column;">
        <div class="detail-panel-header">
          <h3 class="detail-panel-title">工单详情</h3>
          <button class="detail-panel-close" data-close-ticket-detail>✕</button>
        </div>
        <div class="detail-panel-body" style="flex: 1; overflow-y: auto;">
          ${renderTicketDetailContent(ticket, maintenance, evaluation, inspections, room)}
        </div>
        <div class="detail-panel-footer">
          ${ticket.status === 'pending' && Store.canAssignTicket() ? `
            <button class="btn btn-primary" id="detail-assign-btn">派单</button>
          ` : ''}
          ${ticket.status === 'assigned' && Store.isMaintenance() && ticket.assignedTo === Store.getUser()?.id ? `
            <button class="btn btn-success" id="detail-start-btn">开始维修</button>
          ` : ''}
          ${ticket.status === 'in_progress' && Store.isMaintenance() && ticket.assignedTo === Store.getUser()?.id ? `
            <button class="btn btn-success" id="detail-complete-btn">完成维修</button>
          ` : ''}
          ${ticket.status === 'completed' && Store.canAssignTicket() ? `
            <button class="btn btn-success" id="detail-inspect-pass-btn">复查通过</button>
            <button class="btn btn-danger" id="detail-inspect-fail-btn">复查失败</button>
          ` : ''}
          ${ticket.status === 'completed' && Store.canEvaluate() && !evaluation ? `
            <button class="btn btn-warning" id="detail-evaluate-btn">评价服务</button>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', content);

  const closeBtn = document.querySelector('[data-close-ticket-detail]');
  const overlay = document.querySelector('.modal-overlay');

  closeBtn.addEventListener('click', () => {
    overlay.remove();
    selectedTicket = null;
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.remove();
      selectedTicket = null;
    }
  });

  bindTicketDetailEvents(ticket);
}

function renderTicketDetailContent(ticket, maintenance, evaluation, inspections, room) {
  return `
    <div class="detail-section">
      <h4 class="detail-section-title">基本信息</h4>
      <div class="detail-row">
        <span class="detail-label">工单编号</span>
        <span class="detail-value">${ticket.ticketNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">房间</span>
        <span class="detail-value">${ticket.roomNumber}房 ${room ? `(${room.typeName})` : ''}</span>
      </div>
      ${room ? `
        <div class="detail-row">
          <span class="detail-label">房间状态</span>
          <span class="badge room-${room.status}">${Utils.getRoomStatusName(room.status)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">使用状态</span>
          <span class="badge ${room.isOutOfService ? 'badge-danger' : 'badge-success'}">
            ${room.isOutOfService ? '已停用' : '正常使用'}
          </span>
        </div>
      ` : ''}
      <div class="detail-row">
        <span class="detail-label">状态</span>
        <span class="badge ticket-${ticket.status}">${Utils.getStatusName(ticket.status)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">优先级</span>
        <span class="badge priority-${ticket.priority}">${Utils.getPriorityName(ticket.priority)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">类别</span>
        <span class="detail-value">${ticket.categoryName}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">报修人</span>
        <span class="detail-value">${Utils.escapeHtml(ticket.reporterName)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">维修人员</span>
        <span class="detail-value">${ticket.assignedName ? Utils.escapeHtml(ticket.assignedName) : '待派单'}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">创建时间</span>
        <span class="detail-value">${Utils.formatDate(ticket.createdAt)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">截止时间</span>
        <span class="detail-value" style="color: ${ticket.isOverdue ? 'var(--danger)' : 'inherit'};">
          ${Utils.formatDate(ticket.dueTime)}
          ${ticket.isOverdue ? '<span class="badge badge-overdue" style="margin-left: 0.5rem;">超时</span>' : ''}
        </span>
      </div>
    </div>

    <div class="detail-section">
      <h4 class="detail-section-title">问题描述</h4>
      <div style="font-weight: 500; margin-bottom: 0.5rem;">${Utils.escapeHtml(ticket.title)}</div>
      <div class="text-sm text-muted">${Utils.escapeHtml(ticket.description)}</div>
    </div>

    ${maintenance ? `
      <div class="detail-section">
        <h4 class="detail-section-title">维修记录</h4>
        <div class="detail-row">
          <span class="detail-label">开始时间</span>
          <span class="detail-value">${Utils.formatDate(maintenance.startedAt)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">完成时间</span>
          <span class="detail-value">${maintenance.completedAt ? Utils.formatDate(maintenance.completedAt) : '-'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">工时</span>
          <span class="detail-value">${maintenance.laborHours ? maintenance.laborHours + '小时' : '-'}</span>
        </div>
        ${maintenance.diagnosis ? `
          <div class="detail-row" style="flex-direction: column; align-items: flex-start; gap: 0.25rem;">
            <span class="detail-label">诊断结果</span>
            <span class="detail-value" style="font-weight: normal;">${Utils.escapeHtml(maintenance.diagnosis)}</span>
          </div>
        ` : ''}
        ${maintenance.solution ? `
          <div class="detail-row" style="flex-direction: column; align-items: flex-start; gap: 0.25rem;">
            <span class="detail-label">解决方案</span>
            <span class="detail-value" style="font-weight: normal;">${Utils.escapeHtml(maintenance.solution)}</span>
          </div>
        ` : ''}
        ${maintenance.partsUsed && maintenance.partsUsed.length > 0 ? `
          <div class="detail-row" style="flex-direction: column; align-items: flex-start; gap: 0.5rem;">
            <span class="detail-label">使用备件</span>
            <div style="width: 100%;">
              ${maintenance.partsUsed.map(p => `
                <div style="display: flex; justify-content: space-between; padding: 0.25rem 0;">
                  <span>${Utils.escapeHtml(p.partName)}</span>
                  <span>x${p.quantity}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    ` : ''}

    ${inspections && inspections.length > 0 ? `
      <div class="detail-section">
        <h4 class="detail-section-title">复查记录</h4>
        ${inspections.map(inspection => `
          <div class="comment-item" style="border-left: 4px solid ${inspection.result === 'passed' ? 'var(--success)' : 'var(--danger)'}; margin-bottom: 0.75rem;">
            <div class="comment-header">
              <span class="comment-author">
                ${Utils.escapeHtml(inspection.inspectorName)}
                <span class="badge ${inspection.result === 'passed' ? 'badge-success' : 'badge-danger'}" style="margin-left: 0.5rem; font-size: 0.65rem;">
                  ${inspection.result === 'passed' ? '复查通过' : '复查失败'}
                </span>
              </span>
              <span class="comment-time">${Utils.formatDate(inspection.createdAt)}</span>
            </div>
            ${inspection.comment ? `
              <div class="comment-content">${Utils.escapeHtml(inspection.comment)}</div>
            ` : ''}
            ${inspection.roomRestored ? `
              <div style="font-size: 0.75rem; color: var(--success); margin-top: 0.25rem;">
                ✓ 房间已恢复使用
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    ` : ''}

    ${evaluation ? `
      <div class="detail-section">
        <h4 class="detail-section-title">服务评价</h4>
        <div class="detail-row">
          <span class="detail-label">综合评分</span>
          <span class="detail-value">${renderStars(evaluation.rating)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">及时性</span>
          <span class="detail-value">${renderStars(evaluation.timeliness)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">质量</span>
          <span class="detail-value">${renderStars(evaluation.quality)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">态度</span>
          <span class="detail-value">${renderStars(evaluation.attitude)}</span>
        </div>
        ${evaluation.comment ? `
          <div class="detail-row" style="flex-direction: column; align-items: flex-start; gap: 0.25rem;">
            <span class="detail-label">评价内容</span>
            <span class="detail-value" style="font-weight: normal;">${Utils.escapeHtml(evaluation.comment)}</span>
          </div>
        ` : ''}
        <div class="detail-row">
          <span class="detail-label">评价人</span>
          <span class="detail-value">${Utils.escapeHtml(evaluation.evaluatorName)}</span>
        </div>
      </div>
    ` : ''}

    <div class="detail-section">
      <h4 class="detail-section-title">沟通记录</h4>
      ${ticket.comments && ticket.comments.length > 0 ? `
        ${ticket.comments.map(comment => `
          <div class="comment-item">
            <div class="comment-header">
              <span class="comment-author">${Utils.escapeHtml(comment.userName)}</span>
              <span class="comment-time">${Utils.formatDate(comment.createdAt)}</span>
            </div>
            <div class="comment-content">${Utils.escapeHtml(comment.content)}</div>
          </div>
        `).join('')}
      ` : `
        <div class="text-sm text-muted" style="padding: 1rem 0;">暂无沟通记录</div>
      `}
      <div class="comment-input">
        <input type="text" class="form-input" id="comment-input" placeholder="添加评论...">
        <button class="btn btn-primary btn-sm" id="send-comment-btn">发送</button>
      </div>
    </div>
  `;
}

function bindTicketDetailEvents(ticket) {
  const sendBtn = document.getElementById('send-comment-btn');
  const commentInput = document.getElementById('comment-input');

  if (sendBtn && commentInput) {
    sendBtn.addEventListener('click', async () => {
      const content = commentInput.value.trim();
      if (!content) {
        showToast('请输入评论内容', 'warning');
        return;
      }

      try {
        await API.tickets.addComment(ticket.id, content);
        showToast('评论已添加', 'success');
        await openTicketDetail(ticket.id);
        document.querySelector('.modal-overlay').remove();
      } catch (error) {
        showToast(error.message, 'error');
      }
    });

    commentInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        sendBtn.click();
      }
    });
  }

  const assignBtn = document.getElementById('detail-assign-btn');
  if (assignBtn) {
    assignBtn.addEventListener('click', () => {
      document.querySelector('.modal-overlay').remove();
      openAssignTicketModal(ticket.id);
    });
  }

  const startBtn = document.getElementById('detail-start-btn');
  if (startBtn) {
    startBtn.addEventListener('click', async () => {
      try {
        await API.tickets.start(ticket.id);
        showToast('已开始维修', 'success');
        document.querySelector('.modal-overlay').remove();
        await loadTicketsData();
        refreshTicketsTable();
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }

  const completeBtn = document.getElementById('detail-complete-btn');
  if (completeBtn) {
    completeBtn.addEventListener('click', () => {
      document.querySelector('.modal-overlay').remove();
      openCompleteTicketModal(ticket.id);
    });
  }

  const inspectPassBtn = document.getElementById('detail-inspect-pass-btn');
  if (inspectPassBtn) {
    inspectPassBtn.addEventListener('click', async () => {
      const ticketData = ticketsData.find(t => t.id === ticket.id);
      const room = roomsData.find(r => r.id === ticketData?.roomId);
      const isOutOfService = room?.isOutOfService;
      
      if (isOutOfService) {
        openInspectPassModal(ticket.id);
      } else {
        try {
          await API.tickets.inspectPass(ticket.id, '', false);
          showToast('复查通过，房间已更新为干净状态', 'success');
          document.querySelector('.modal-overlay').remove();
          await Promise.all([loadTicketsData(), loadRoomsData()]);
          refreshTicketsTable();
        } catch (error) {
          showToast(error.message, 'error');
        }
      }
    });
  }

  const inspectFailBtn = document.getElementById('detail-inspect-fail-btn');
  if (inspectFailBtn) {
    inspectFailBtn.addEventListener('click', () => {
      document.querySelector('.modal-overlay').remove();
      openInspectFailModal(ticket.id);
    });
  }

  const evaluateBtn = document.getElementById('detail-evaluate-btn');
  if (evaluateBtn) {
    evaluateBtn.addEventListener('click', () => {
      document.querySelector('.modal-overlay').remove();
      openEvaluateModal(ticket.id);
    });
  }
}

function openAssignTicketModal(ticketId) {
  const ticket = ticketsData.find(t => t.id === ticketId);
  if (!ticket) return;

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">派单 - ${ticket.ticketNumber}</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">工单标题</label>
        <div class="text-sm text-muted">${Utils.escapeHtml(ticket.title)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">选择维修人员 *</label>
        <select class="form-input" id="assign-engineer">
          <option value="">请选择维修人员</option>
          ${engineersList.map(e => `
            <option value="${e.id}">${Utils.escapeHtml(e.name)}</option>
          `).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">预计时长（分钟）</label>
        <input type="number" class="form-input" id="assign-estimated-time" value="60" min="15" step="15">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-assign-btn">确认派单</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-assign-btn');
  submitBtn.addEventListener('click', async () => {
    const engineerId = document.getElementById('assign-engineer').value;
    const estimatedTime = parseInt(document.getElementById('assign-estimated-time').value);

    if (!engineerId) {
      showToast('请选择维修人员', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.assign(ticketId, engineerId, estimatedTime);
      showToast('派单成功', 'success');
      closeModal(modal);
      await loadTicketsData();
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '确认派单';
    }
  });
}

function openCompleteTicketModal(ticketId) {
  const ticket = ticketsData.find(t => t.id === ticketId);
  if (!ticket) return;

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">完成维修 - ${ticket.ticketNumber}</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">实际工时（小时）</label>
        <input type="number" class="form-input" id="complete-labor-hours" value="1" min="0" step="0.25">
      </div>
      <div class="form-group">
        <label class="form-label">诊断结果</label>
        <textarea class="form-input" id="complete-diagnosis" rows="2" placeholder="描述问题诊断结果"></textarea>
      </div>
      <div class="form-group">
        <label class="form-label">解决方案</label>
        <textarea class="form-input" id="complete-solution" rows="2" placeholder="描述采取的解决方案"></textarea>
      </div>
      <div class="form-group">
        <label class="form-label">使用备件</label>
        <div id="parts-container">
          <div class="parts-row" style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
            <select class="form-input" style="flex: 1;" id="part-select-0">
              <option value="">选择备件</option>
              ${sparePartsList.map(p => `
                <option value="${p.id}" data-name="${Utils.escapeHtml(p.name)}" data-stock="${p.stock}">
                  ${Utils.escapeHtml(p.name)} (库存: ${p.stock})
                </option>
              `).join('')}
            </select>
            <input type="number" class="form-input" style="width: 80px;" id="part-qty-0" value="1" min="1">
            <button class="btn btn-outline btn-sm" onclick="this.parentElement.remove();" style="white-space: nowrap;">删除</button>
          </div>
        </div>
        <button class="btn btn-outline btn-sm mt-2" id="add-part-btn">➕ 添加备件</button>
      </div>
      <div class="form-group">
        <label class="form-label">备注</label>
        <textarea class="form-input" id="complete-notes" rows="2" placeholder="其他备注信息"></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-complete-btn">确认完成</button>
    </div>
  `;

  const modal = showModal(content);

  let partCount = 1;
  const addPartBtn = document.getElementById('add-part-btn');
  addPartBtn.addEventListener('click', () => {
    const container = document.getElementById('parts-container');
    const newRow = document.createElement('div');
    newRow.className = 'parts-row';
    newRow.style.cssText = 'display: flex; gap: 0.5rem; margin-bottom: 0.5rem;';
    newRow.innerHTML = `
      <select class="form-input" style="flex: 1;" id="part-select-${partCount}">
        <option value="">选择备件</option>
        ${sparePartsList.map(p => `
          <option value="${p.id}" data-name="${Utils.escapeHtml(p.name)}" data-stock="${p.stock}">
            ${Utils.escapeHtml(p.name)} (库存: ${p.stock})
          </option>
        `).join('')}
      </select>
      <input type="number" class="form-input" style="width: 80px;" id="part-qty-${partCount}" value="1" min="1">
      <button class="btn btn-outline btn-sm" onclick="this.parentElement.remove();" style="white-space: nowrap;">删除</button>
    `;
    container.appendChild(newRow);
    partCount++;
  });

  const submitBtn = document.getElementById('submit-complete-btn');
  submitBtn.addEventListener('click', async () => {
    const laborHours = parseFloat(document.getElementById('complete-labor-hours').value) || 0;
    const diagnosis = document.getElementById('complete-diagnosis').value;
    const solution = document.getElementById('complete-solution').value;
    const notes = document.getElementById('complete-notes').value;

    const partsUsed = [];
    const rows = document.querySelectorAll('.parts-row');
    rows.forEach((row, index) => {
      const select = row.querySelector('select');
      const qtyInput = row.querySelector('input[type="number"]');
      if (select && select.value && qtyInput) {
        const option = select.options[select.selectedIndex];
        partsUsed.push({
          partId: select.value,
          partName: option.getAttribute('data-name'),
          quantity: parseInt(qtyInput.value) || 1,
          unitPrice: 0
        });
      }
    });

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.complete(ticketId, {
        diagnosis,
        solution,
        partsUsed,
        laborHours,
        notes
      });
      showToast('维修完成', 'success');
      closeModal(modal);
      await loadTicketsData();
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '确认完成';
    }
  });
}

function openEvaluateModal(ticketId) {
  const ticket = ticketsData.find(t => t.id === ticketId);
  if (!ticket) return;

  let ratings = { rating: 0, timeliness: 0, quality: 0, attitude: 0 };

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">服务评价</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">工单</label>
        <div class="text-sm text-muted">${ticket.ticketNumber} - ${Utils.escapeHtml(ticket.title)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">维修人员</label>
        <div class="text-sm text-muted">${ticket.assignedName}</div>
      </div>
      <div class="form-group">
        <label class="form-label">综合评分 *</label>
        <div class="star-rating" id="rating-overall">
          ${[1,2,3,4,5].map(i => `<span class="star" data-rating="${i}">★</span>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">及时性</label>
        <div class="star-rating" id="rating-timeliness">
          ${[1,2,3,4,5].map(i => `<span class="star" data-rating="${i}">★</span>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">维修质量</label>
        <div class="star-rating" id="rating-quality">
          ${[1,2,3,4,5].map(i => `<span class="star" data-rating="${i}">★</span>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">服务态度</label>
        <div class="star-rating" id="rating-attitude">
          ${[1,2,3,4,5].map(i => `<span class="star" data-rating="${i}">★</span>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">评价内容</label>
        <textarea class="form-input" id="eval-comment" rows="3" placeholder="请输入您的评价（可选）"></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-eval-btn">提交评价</button>
    </div>
  `;

  const modal = showModal(content);

  const ratingGroups = ['overall', 'timeliness', 'quality', 'attitude'];
  ratingGroups.forEach(group => {
    const container = document.getElementById(`rating-${group}`);
    const stars = container.querySelectorAll('.star');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        const value = parseInt(star.getAttribute('data-rating'));
        if (group === 'overall') ratings.rating = value;
        else ratings[group] = value;
        
        stars.forEach(s => {
          const v = parseInt(s.getAttribute('data-rating'));
          s.classList.toggle('active', v <= value);
        });
      });
    });
  });

  const submitBtn = document.getElementById('submit-eval-btn');
  submitBtn.addEventListener('click', async () => {
    if (ratings.rating === 0) {
      showToast('请选择综合评分', 'warning');
      return;
    }

    const comment = document.getElementById('eval-comment').value;

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.evaluations.create({
        ticketId,
        rating: ratings.rating,
        timeliness: ratings.timeliness || ratings.rating,
        quality: ratings.quality || ratings.rating,
        attitude: ratings.attitude || ratings.rating,
        comment
      });
      showToast('评价提交成功', 'success');
      closeModal(modal);
      await loadTicketsData();
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交评价';
    }
  });
}

function openInspectPassModal(ticketId) {
  const ticket = ticketsData.find(t => t.id === ticketId);
  if (!ticket) return;

  const room = roomsData.find(r => r.id === ticket.roomId);

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">复查通过 - ${ticket.ticketNumber}</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">工单标题</label>
        <div class="text-sm text-muted">${Utils.escapeHtml(ticket.title)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">房间</label>
        <div class="text-sm text-muted">${ticket.roomNumber}房</div>
      </div>
      ${room?.isOutOfService ? `
        <div class="form-group">
          <div class="form-check">
            <input type="checkbox" id="restore-room" class="form-check-input" checked>
            <label for="restore-room" class="form-check-label">同时恢复该房间使用（解除停用）</label>
          </div>
        </div>
      ` : ''}
      <div class="form-group">
        <label class="form-label">备注</label>
        <textarea class="form-input" id="inspect-pass-comment" rows="2" placeholder="复查通过的备注信息（可选）"></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-success" id="submit-inspect-pass-btn">确认通过</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-inspect-pass-btn');
  submitBtn.addEventListener('click', async () => {
    const restoreRoom = document.getElementById('restore-room')?.checked || false;
    const comment = document.getElementById('inspect-pass-comment')?.value || '';

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.inspectPass(ticketId, comment, restoreRoom);
      showToast(restoreRoom ? '复查通过，房间已恢复使用' : '复查通过，房间已更新为干净状态', 'success');
      closeModal(modal);
      await Promise.all([loadTicketsData(), loadRoomsData()]);
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '确认通过';
    }
  });
}

function openInspectFailModal(ticketId) {
  const ticket = ticketsData.find(t => t.id === ticketId);
  if (!ticket) return;

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">复查失败 - ${ticket.ticketNumber}</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">工单标题</label>
        <div class="text-sm text-muted">${Utils.escapeHtml(ticket.title)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">失败原因 *</label>
        <textarea class="form-input" id="inspect-fail-reason" rows="3" placeholder="请详细说明复查未通过的原因" required></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-danger" id="submit-inspect-fail-btn">确认失败</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-inspect-fail-btn');
  submitBtn.addEventListener('click', async () => {
    const reason = document.getElementById('inspect-fail-reason').value;

    if (!reason || !reason.trim()) {
      showToast('请填写复查失败原因', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.inspectFail(ticketId, reason.trim());
      showToast('复查未通过，工单已重新开启', 'warning');
      closeModal(modal);
      await Promise.all([loadTicketsData(), loadRoomsData()]);
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '确认失败';
    }
  });
}

function openCreateTicketModal() {
  const availableRooms = roomsData.filter(r => !r.isOutOfService);

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">新建报修工单</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <form id="new-ticket-form">
        <div class="form-group">
          <label class="form-label">房间 *</label>
          <select class="form-input" id="new-ticket-room" required>
            <option value="">请选择房间</option>
            ${availableRooms.map(r => `
              <option value="${r.id}">${r.roomNumber} - ${r.typeName}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">报修类别 *</label>
          <select class="form-input" id="new-ticket-category" required>
            <option value="">请选择类别</option>
            <option value="plumbing">水电维修</option>
            <option value="hvac">空调系统</option>
            <option value="electric">电器设备</option>
            <option value="furniture">家具设备</option>
            <option value="security">门锁安防</option>
            <option value="other">其他</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">优先级</label>
          <select class="form-input" id="new-ticket-priority">
            <option value="low">低</option>
            <option value="medium" selected>中</option>
            <option value="high">高</option>
            <option value="urgent">紧急</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">标题 *</label>
          <input type="text" class="form-input" id="new-ticket-title" placeholder="简要描述问题" required>
        </div>
        <div class="form-group">
          <label class="form-label">详细描述 *</label>
          <textarea class="form-input" id="new-ticket-description" rows="4" placeholder="详细描述问题情况" required></textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-new-ticket-btn">提交报修</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-new-ticket-btn');
  submitBtn.addEventListener('click', async () => {
    const roomId = document.getElementById('new-ticket-room').value;
    const category = document.getElementById('new-ticket-category').value;
    const priority = document.getElementById('new-ticket-priority').value;
    const title = document.getElementById('new-ticket-title').value.trim();
    const description = document.getElementById('new-ticket-description').value.trim();

    if (!roomId || !category || !title || !description) {
      showToast('请填写必填项', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.create({ roomId, category, priority, title, description });
      showToast('报修工单创建成功', 'success');
      closeModal(modal);
      await loadTicketsData();
      refreshTicketsTable();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交报修';
    }
  });
}
