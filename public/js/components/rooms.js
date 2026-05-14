let roomsData = [];
let selectedRoomId = null;
let roomsFilter = { status: '', floor: '', outOfService: '' };

function RoomsPage() {
  const floors = [...new Set(roomsData.map(r => r.floor))].sort((a, b) => a - b);

  return `
    <div class="room-legend">
      <div class="legend-item">
        <span class="legend-dot clean"></span>
        <span>干净房</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot occupied"></span>
        <span>住客房</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot dirty"></span>
        <span>脏房</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot inspection"></span>
        <span>待检查</span>
      </div>
      <div class="legend-item">
        <span class="legend-dot oos"></span>
        <span>停用房</span>
      </div>
    </div>

    <div class="filters-bar">
      <div class="filter-group">
        <label class="text-sm text-muted">状态：</label>
        <select class="filter-select" id="room-status-filter">
          <option value="">全部</option>
          <option value="clean">干净房</option>
          <option value="occupied">住客房</option>
          <option value="dirty">脏房</option>
          <option value="inspection">待检查</option>
        </select>
      </div>
      <div class="filter-group">
        <label class="text-sm text-muted">楼层：</label>
        <select class="filter-select" id="room-floor-filter">
          <option value="">全部</option>
          ${floors.map(f => `<option value="${f}">${f}楼</option>`).join('')}
        </select>
      </div>
      <div class="filter-group">
        <label class="text-sm text-muted">停用：</label>
        <select class="filter-select" id="room-oos-filter">
          <option value="">全部</option>
          <option value="true">仅停用房</option>
          <option value="false">非停用房</option>
        </select>
      </div>
      ${Store.canCreateTicket() ? `
        <button class="btn btn-primary" id="new-ticket-btn" style="margin-left: auto;">
          ➕ 新建报修
        </button>
      ` : ''}
    </div>

    <div id="rooms-grid" class="rooms-grid">
      ${renderRoomsGrid()}
    </div>
  `;
}

function renderRoomsGrid() {
  let rooms = [...roomsData];

  if (roomsFilter.status) {
    rooms = rooms.filter(r => r.status === roomsFilter.status);
  }
  if (roomsFilter.floor) {
    rooms = rooms.filter(r => r.floor === parseInt(roomsFilter.floor));
  }
  if (roomsFilter.outOfService === 'true') {
    rooms = rooms.filter(r => r.isOutOfService);
  } else if (roomsFilter.outOfService === 'false') {
    rooms = rooms.filter(r => !r.isOutOfService);
  }

  if (rooms.length === 0) {
    return `
      <div style="grid-column: 1/-1;">
        <div class="empty-state">
          <div class="empty-icon">🛏️</div>
          <div class="empty-title">没有符合条件的房间</div>
          <div class="empty-description">请尝试调整筛选条件</div>
        </div>
      </div>
    `;
  }

  return rooms.map(room => `
    <div class="room-card ${room.isOutOfService ? 'out-of-service' : ''} ${selectedRoomId === room.id ? 'selected' : ''}" data-room-id="${room.id}">
      <div class="room-number">${room.roomNumber}</div>
      <div class="room-type">${Utils.escapeHtml(room.typeName)}</div>
      <span class="badge room-status status-${room.status}">${Utils.getStatusName(room.status)}</span>
      ${room.isOutOfService ? `
        <div class="badge room-ticket-badge" style="background: var(--danger); color: white;">已停用</div>
      ` : ''}
      ${room.hasActiveTicket ? `
        <div class="badge room-ticket-badge priority-urgent">有工单</div>
      ` : ''}
      <div class="room-floor">${room.floor}楼 · ${room.area}㎡</div>
    </div>
  `).join('');
}

function openRoomDetail(roomId) {
  selectedRoomId = roomId;
  const room = roomsData.find(r => r.id === roomId);
  if (!room) return;

  const canChangeStatus = !Store.isMaintenance();
  const canManageOOS = Store.canManageOutOfService();

  const content = `
    <div class="modal-overlay" style="display: flex; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 300;">
      <div class="detail-panel open" style="position: fixed; top: 0; right: 0; width: 100%; max-width: 500px; height: 100vh; background: white; z-index: 301; transform: translateX(0);">
        <div class="detail-panel-header">
          <h3 class="detail-panel-title">${room.roomNumber}房 - ${Utils.escapeHtml(room.typeName)}</h3>
          <button class="detail-panel-close" data-close-room-detail>✕</button>
        </div>
        <div class="detail-panel-body" id="room-detail-body">
          ${renderRoomDetailContent(room)}
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', content);

  const closeBtn = document.querySelector('[data-close-room-detail]');
  const overlay = document.querySelector('.modal-overlay');

  closeBtn.addEventListener('click', () => {
    overlay.remove();
    selectedRoomId = null;
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.remove();
      selectedRoomId = null;
    }
  });

  bindRoomDetailEvents(room);
}

function renderRoomDetailContent(room) {
  const canChangeStatus = !Store.isMaintenance();
  const canManageOOS = Store.canManageOutOfService();

  return `
    <div class="detail-section">
      <h4 class="detail-section-title">房间信息</h4>
      <div class="detail-row">
        <span class="detail-label">房号</span>
        <span class="detail-value">${room.roomNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">房型</span>
        <span class="detail-value">${Utils.escapeHtml(room.typeName)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">楼层</span>
        <span class="detail-value">${room.floor}楼</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">面积</span>
        <span class="detail-value">${room.area}㎡</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">价格</span>
        <span class="detail-value">${Utils.formatCurrency(room.price)}/晚</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">当前状态</span>
        <span class="badge status-${room.status}">${Utils.getStatusName(room.status)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">停用状态</span>
        <span class="badge ${room.isOutOfService ? 'ticket-completed' : 'ticket-pending'}">${room.isOutOfService ? '已停用' : '正常使用'}</span>
      </div>
      ${room.isOutOfService ? `
        <div class="detail-row">
          <span class="detail-label">停用原因</span>
          <span class="detail-value">${Utils.escapeHtml(room.outOfServiceReason)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">停用时间</span>
          <span class="detail-value">${Utils.formatDate(room.outOfServiceStart)}</span>
        </div>
      ` : ''}
      <div class="detail-row">
        <span class="detail-label">上次清洁</span>
        <span class="detail-value">${Utils.formatDate(room.lastCleanedAt)}</span>
      </div>
    </div>

    ${canChangeStatus ? `
      <div class="detail-section">
        <h4 class="detail-section-title">状态变更</h4>
        <div class="form-group">
          <label class="form-label">更改为</label>
          <select class="form-input" id="new-room-status">
            <option value="clean" ${room.status === 'clean' ? 'selected' : ''}>干净房</option>
            <option value="occupied" ${room.status === 'occupied' ? 'selected' : ''}>住客房</option>
            <option value="dirty" ${room.status === 'dirty' ? 'selected' : ''}>脏房</option>
            <option value="inspection" ${room.status === 'inspection' ? 'selected' : ''}>待检查</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">变更原因</label>
          <input type="text" class="form-input" id="room-status-reason" placeholder="可选，填写变更原因">
        </div>
        <button class="btn btn-primary btn-block" id="change-room-status-btn">更新状态</button>
      </div>
    ` : ''}

    ${canManageOOS ? `
      <div class="detail-section">
        <h4 class="detail-section-title">停用房管理</h4>
        ${room.isOutOfService ? `
          <button class="btn btn-success btn-block" id="restore-room-btn">
            🔓 恢复房间使用
          </button>
        ` : `
          <div class="form-group">
            <label class="form-label">停用原因</label>
            <input type="text" class="form-input" id="out-of-service-reason" placeholder="请输入停用原因">
          </div>
          <button class="btn btn-danger btn-block" id="disable-room-btn">
            🔒 停用房间
          </button>
        `}
      </div>
    ` : ''}

    ${Store.canCreateTicket() ? `
      <div class="detail-section">
        <h4 class="detail-section-title">快速操作</h4>
        <button class="btn btn-warning btn-block" id="quick-ticket-btn">
          ➕ 为此房间报修
        </button>
      </div>
    ` : ''}
  `;
}

function bindRoomDetailEvents(room) {
  const changeBtn = document.getElementById('change-room-status-btn');
  if (changeBtn) {
    changeBtn.addEventListener('click', async () => {
      const newStatus = document.getElementById('new-room-status').value;
      const reason = document.getElementById('room-status-reason').value;

      try {
        await API.rooms.updateStatus(room.id, newStatus, reason);
        showToast('房间状态已更新', 'success');
        await loadRoomsData();
        const updatedRoom = roomsData.find(r => r.id === room.id);
        if (updatedRoom) {
          document.getElementById('room-detail-body').innerHTML = renderRoomDetailContent(updatedRoom);
          bindRoomDetailEvents(updatedRoom);
        }
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }

  const disableBtn = document.getElementById('disable-room-btn');
  if (disableBtn) {
    disableBtn.addEventListener('click', async () => {
      const reason = document.getElementById('out-of-service-reason').value;
      if (!reason.trim()) {
        showToast('请输入停用原因', 'warning');
        return;
      }

      try {
        await API.rooms.setOutOfService(room.id, true, reason);
        showToast('房间已停用', 'success');
        await loadRoomsData();
        const updatedRoom = roomsData.find(r => r.id === room.id);
        if (updatedRoom) {
          document.getElementById('room-detail-body').innerHTML = renderRoomDetailContent(updatedRoom);
          bindRoomDetailEvents(updatedRoom);
        }
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }

  const restoreBtn = document.getElementById('restore-room-btn');
  if (restoreBtn) {
    restoreBtn.addEventListener('click', async () => {
      try {
        await API.rooms.setOutOfService(room.id, false);
        showToast('房间已恢复使用', 'success');
        await loadRoomsData();
        const updatedRoom = roomsData.find(r => r.id === room.id);
        if (updatedRoom) {
          document.getElementById('room-detail-body').innerHTML = renderRoomDetailContent(updatedRoom);
          bindRoomDetailEvents(updatedRoom);
        }
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
  }

  const quickTicketBtn = document.getElementById('quick-ticket-btn');
  if (quickTicketBtn) {
    quickTicketBtn.addEventListener('click', () => {
      document.querySelector('.modal-overlay').remove();
      selectedRoomId = null;
      openNewTicketModal(room.id);
    });
  }
}

async function loadRoomsData() {
  try {
    const result = await API.rooms.getAll();
    roomsData = result.data;
    renderCurrentPage();
  } catch (error) {
    console.error('加载房间数据失败:', error);
    showToast(error.message || '加载失败', 'error');
  }
}

function bindRoomsEvents() {
  const statusFilter = document.getElementById('room-status-filter');
  const floorFilter = document.getElementById('room-floor-filter');
  const oosFilter = document.getElementById('room-oos-filter');

  if (statusFilter) {
    statusFilter.value = roomsFilter.status;
    statusFilter.addEventListener('change', () => {
      roomsFilter.status = statusFilter.value;
      refreshRoomsGrid();
    });
  }

  if (floorFilter) {
    floorFilter.value = roomsFilter.floor;
    floorFilter.addEventListener('change', () => {
      roomsFilter.floor = floorFilter.value;
      refreshRoomsGrid();
    });
  }

  if (oosFilter) {
    oosFilter.value = roomsFilter.outOfService;
    oosFilter.addEventListener('change', () => {
      roomsFilter.outOfService = oosFilter.value;
      refreshRoomsGrid();
    });
  }

  const roomCards = document.querySelectorAll('.room-card');
  roomCards.forEach(card => {
    card.addEventListener('click', () => {
      const roomId = card.getAttribute('data-room-id');
      openRoomDetail(roomId);
    });
  });

  const newTicketBtn = document.getElementById('new-ticket-btn');
  if (newTicketBtn) {
    newTicketBtn.addEventListener('click', () => {
      openNewTicketModal();
    });
  }
}

function refreshRoomsGrid() {
  const grid = document.getElementById('rooms-grid');
  if (grid) {
    grid.innerHTML = renderRoomsGrid();
    const roomCards = grid.querySelectorAll('.room-card');
    roomCards.forEach(card => {
      card.addEventListener('click', () => {
        const roomId = card.getAttribute('data-room-id');
        openRoomDetail(roomId);
      });
    });
  }
}

function openNewTicketModal(preSelectedRoomId = null) {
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
          <select class="form-input" id="ticket-room" required>
            <option value="">请选择房间</option>
            ${availableRooms.map(r => `
              <option value="${r.id}" ${preSelectedRoomId === r.id ? 'selected' : ''}>
                ${r.roomNumber} - ${r.typeName}
              </option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">报修类别 *</label>
          <select class="form-input" id="ticket-category" required>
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
          <select class="form-input" id="ticket-priority">
            <option value="low">低</option>
            <option value="medium" selected>中</option>
            <option value="high">高</option>
            <option value="urgent">紧急</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">标题 *</label>
          <input type="text" class="form-input" id="ticket-title" placeholder="简要描述问题" required>
        </div>
        <div class="form-group">
          <label class="form-label">详细描述 *</label>
          <textarea class="form-input" id="ticket-description" rows="4" placeholder="详细描述问题情况" required></textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-ticket-btn">提交报修</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-ticket-btn');
  submitBtn.addEventListener('click', async () => {
    const roomId = document.getElementById('ticket-room').value;
    const category = document.getElementById('ticket-category').value;
    const priority = document.getElementById('ticket-priority').value;
    const title = document.getElementById('ticket-title').value.trim();
    const description = document.getElementById('ticket-description').value.trim();

    if (!roomId || !category || !title || !description) {
      showToast('请填写必填项', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中...';

    try {
      await API.tickets.create({
        roomId,
        category,
        priority,
        title,
        description
      });

      showToast('报修工单创建成功', 'success');
      closeModal(modal);
      Router.navigate('tickets');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '提交报修';
    }
  });
}
