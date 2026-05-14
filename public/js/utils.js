const Utils = {
  formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  formatDateShort(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${month}-${day} ${hours}:${minutes}`;
  },

  getRelativeTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return this.formatDateShort(dateStr);
  },

  getTimeUntil(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date - now;
    const isPast = diff < 0;
    const absDiff = Math.abs(diff);
    const hours = Math.floor(absDiff / (1000 * 60 * 60));
    const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

    if (isPast) {
      if (hours > 0) return `已超时 ${hours}小时${minutes}分钟`;
      return `已超时 ${minutes}分钟`;
    }
    if (hours > 0) return `剩余 ${hours}小时${minutes}分钟`;
    return `剩余 ${minutes}分钟`;
  },

  getRoleName(role) {
    const roles = {
      manager: '店长',
      frontdesk: '前台',
      housekeeping: '客房主管',
      maintenance: '工程维修'
    };
    return roles[role] || role;
  },

  getStatusName(status) {
    const statuses = {
      clean: '干净房',
      occupied: '住客房',
      dirty: '脏房',
      inspection: '待检查',
      pending: '待派单',
      assigned: '已派单',
      in_progress: '维修中',
      completed: '已完成',
      closed: '已关闭',
      cancelled: '已取消'
    };
    return statuses[status] || status;
  },

  getRoomStatusName(status) {
    const statuses = {
      clean: '干净房',
      occupied: '住客房',
      dirty: '脏房',
      inspection: '待复查',
      cleaning: '清洁中'
    };
    return statuses[status] || status;
  },

  getPriorityName(priority) {
    const priorities = {
      urgent: '紧急',
      high: '高',
      medium: '中',
      low: '低'
    };
    return priorities[priority] || priority;
  },

  getCategoryName(category) {
    const categories = {
      plumbing: '水电维修',
      hvac: '空调系统',
      electric: '电器设备',
      furniture: '家具设备',
      security: '门锁安防',
      other: '其他'
    };
    return categories[category] || category;
  },

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  debounce(func, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  },

  formatCurrency(amount) {
    if (amount === null || amount === undefined) return '-';
    return '¥' + Number(amount).toFixed(2);
  },

  generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: '✓',
    error: '✕',
    warning: '!',
    info: 'ℹ'
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${Utils.escapeHtml(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function showModal(content, options = {}) {
  const container = document.getElementById('modal-container');
  if (!container) return;

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      ${content}
    </div>
  `;

  container.appendChild(modal);

  const closeBtn = modal.querySelector('.modal-close, [data-close]');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeModal(modal));
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal && !options.disableBackdropClose) {
      closeModal(modal);
    }
  });

  return modal;
}

function closeModal(modal) {
  if (modal) {
    modal.style.opacity = '0';
    setTimeout(() => modal.remove(), 200);
  } else {
    const container = document.getElementById('modal-container');
    if (container) container.innerHTML = '';
  }
}

function showEmptyState(container, options = {}) {
  const { icon = '📭', title = '暂无数据', description = '' } = options;
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">${icon}</div>
      <div class="empty-title">${Utils.escapeHtml(title)}</div>
      <div class="empty-description">${Utils.escapeHtml(description)}</div>
    </div>
  `;
}

function showErrorState(container, options = {}) {
  const { title = '出错了', message = '请稍后重试' } = options;
  container.innerHTML = `
    <div class="error-state">
      <div class="error-state-icon">⚠</div>
      <div class="error-state-content">
        <div class="error-state-title">${Utils.escapeHtml(title)}</div>
        <div class="error-state-message">${Utils.escapeHtml(message)}</div>
      </div>
    </div>
  `;
}

function showLoading(container) {
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
}

function renderStars(count, max = 5) {
  let html = '';
  for (let i = 1; i <= max; i++) {
    html += `<span style="color: ${i <= count ? '#f59e0b' : '#d1d5db'}">★</span>`;
  }
  return html;
}
