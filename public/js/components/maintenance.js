let maintenanceData = [];

function MaintenancePage() {
  return `
    <div class="card">
      <div class="card-header">
        <h3 class="card-title">维修记录</h3>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>工单编号</th>
                <th>房间</th>
                <th>问题描述</th>
                <th>维修人员</th>
                <th>状态</th>
                <th>开始时间</th>
                <th>完成时间</th>
                <th>工时</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="maint-table-body">
              ${renderMaintenanceTable()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderMaintenanceTable() {
  if (maintenanceData.length === 0) {
    return `
      <tr>
        <td colspan="9">
          <div class="empty-state" style="padding: 2rem 1rem;">
            <div class="empty-icon" style="font-size: 2rem;">🔧</div>
            <div class="empty-title" style="font-size: 1rem;">暂无维修记录</div>
            <div class="empty-description">维修人员开始维修后会在此显示</div>
          </div>
        </td>
      </tr>
    `;
  }

  return maintenanceData.map(m => `
    <tr class="table-row-clickable" data-maint-id="${m.id}">
      <td style="font-weight: 500;">${m.ticketNumber}</td>
      <td>${m.roomNumber}房</td>
      <td>${Utils.escapeHtml(m.problemDescription)}</td>
      <td>${Utils.escapeHtml(m.engineerName)}</td>
      <td><span class="badge ticket-${m.status}">${m.status === 'completed' ? '已完成' : '进行中'}</span></td>
      <td class="text-sm text-muted">${Utils.formatDateShort(m.startedAt)}</td>
      <td class="text-sm text-muted">${m.completedAt ? Utils.formatDateShort(m.completedAt) : '-'}</td>
      <td>${m.laborHours ? m.laborHours + '小时' : '-'}</td>
      <td>
        <button class="btn btn-sm btn-outline" data-view-maint="${m.id}">查看详情</button>
      </td>
    </tr>
  `).join('');
}

async function loadMaintenanceData() {
  try {
    const result = await API.maintenance.getAll();
    maintenanceData = result.data;
    renderCurrentPage();
  } catch (error) {
    console.error('加载维修记录失败:', error);
    showToast(error.message || '加载失败', 'error');
  }
}

function bindMaintenanceEvents() {
  document.querySelectorAll('[data-view-maint]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const maintId = btn.getAttribute('data-view-maint');
      await openMaintenanceDetail(maintId);
    });
  });

  document.querySelectorAll('[data-maint-id]').forEach(row => {
    row.addEventListener('click', async () => {
      const maintId = row.getAttribute('data-maint-id');
      await openMaintenanceDetail(maintId);
    });
  });
}

async function openMaintenanceDetail(maintId) {
  try {
    const result = await API.maintenance.getById(maintId);
    const { maintenance, ticket } = result.data;
    renderMaintenanceDetailPanel(maintenance, ticket);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function renderMaintenanceDetailPanel(maintenance, ticket) {
  const content = `
    <div class="modal-overlay" style="display: flex; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 300;">
      <div class="detail-panel open" style="position: fixed; top: 0; right: 0; width: 100%; max-width: 500px; height: 100vh; background: white; z-index: 301; transform: translateX(0);">
        <div class="detail-panel-header">
          <h3 class="detail-panel-title">维修详情</h3>
          <button class="detail-panel-close" data-close-maint-detail>✕</button>
        </div>
        <div class="detail-panel-body">
          <div class="detail-section">
            <h4 class="detail-section-title">工单信息</h4>
            ${ticket ? `
              <div class="detail-row">
                <span class="detail-label">工单编号</span>
                <span class="detail-value">${ticket.ticketNumber}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">工单标题</span>
                <span class="detail-value">${Utils.escapeHtml(ticket.title)}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">优先级</span>
                <span class="badge priority-${ticket.priority}">${Utils.getPriorityName(ticket.priority)}</span>
              </div>
            ` : ''}
          </div>

          <div class="detail-section">
            <h4 class="detail-section-title">维修信息</h4>
            <div class="detail-row">
              <span class="detail-label">房间</span>
              <span class="detail-value">${maintenance.roomNumber}房</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">维修人员</span>
              <span class="detail-value">${Utils.escapeHtml(maintenance.engineerName)}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">状态</span>
              <span class="badge ticket-${maintenance.status}">${maintenance.status === 'completed' ? '已完成' : '进行中'}</span>
            </div>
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
          </div>

          ${maintenance.diagnosis ? `
            <div class="detail-section">
              <h4 class="detail-section-title">诊断结果</h4>
              <div class="text-sm" style="line-height: 1.6;">${Utils.escapeHtml(maintenance.diagnosis)}</div>
            </div>
          ` : ''}

          ${maintenance.solution ? `
            <div class="detail-section">
              <h4 class="detail-section-title">解决方案</h4>
              <div class="text-sm" style="line-height: 1.6;">${Utils.escapeHtml(maintenance.solution)}</div>
            </div>
          ` : ''}

          ${maintenance.partsUsed && maintenance.partsUsed.length > 0 ? `
            <div class="detail-section">
              <h4 class="detail-section-title">使用备件</h4>
              ${maintenance.partsUsed.map(p => `
                <div class="detail-row">
                  <span class="detail-label">${Utils.escapeHtml(p.partName)}</span>
                  <span class="detail-value">x${p.quantity}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${maintenance.notes ? `
            <div class="detail-section">
              <h4 class="detail-section-title">备注</h4>
              <div class="text-sm" style="line-height: 1.6;">${Utils.escapeHtml(maintenance.notes)}</div>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', content);

  const closeBtn = document.querySelector('[data-close-maint-detail]');
  const overlay = document.querySelector('.modal-overlay');

  closeBtn.addEventListener('click', () => {
    overlay.remove();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.remove();
    }
  });
}
