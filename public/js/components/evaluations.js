let evaluationsData = [];
let evaluationsLoading = false;
let evaluationsError = null;

function EvaluationsPage() {
  if (evaluationsLoading) {
    return '<div class="loading"><div class="spinner"></div></div>';
  }

  if (evaluationsError) {
    return showErrorStateElement({
      title: '加载失败',
      message: evaluationsError
    });
  }

  if (!evaluationsData || evaluationsData.length === 0) {
    return showEmptyStateElement({
      icon: '⭐',
      title: '暂无评价数据',
      description: '工单完成后可以进行服务评价'
    });
  }

  const avgRating = evaluationsData.length > 0
    ? (evaluationsData.reduce((sum, e) => sum + e.rating, 0) / evaluationsData.length).toFixed(1)
    : 0;
  const avgTimeliness = evaluationsData.length > 0
    ? (evaluationsData.reduce((sum, e) => sum + e.timeliness, 0) / evaluationsData.length).toFixed(1)
    : 0;
  const avgQuality = evaluationsData.length > 0
    ? (evaluationsData.reduce((sum, e) => sum + e.quality, 0) / evaluationsData.length).toFixed(1)
    : 0;
  const avgAttitude = evaluationsData.length > 0
    ? (evaluationsData.reduce((sum, e) => sum + e.attitude, 0) / evaluationsData.length).toFixed(1)
    : 0;

  return `
    <div class="stats-grid" style="margin-bottom: 1.5rem;">
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">综合评分</span>
          <span class="stat-icon warning">⭐</span>
        </div>
        <div class="stat-value">${avgRating}</div>
        <div class="stat-change text-muted">共 ${evaluationsData.length} 条评价</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">及时性</span>
          <span class="stat-icon primary">⏰</span>
        </div>
        <div class="stat-value">${avgTimeliness}</div>
        <div class="stat-change text-muted">响应速度评分</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">维修质量</span>
          <span class="stat-icon success">🔧</span>
        </div>
        <div class="stat-value">${avgQuality}</div>
        <div class="stat-change text-muted">维修效果评分</div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <span class="stat-label">服务态度</span>
          <span class="stat-icon">😊</span>
        </div>
        <div class="stat-value">${avgAttitude}</div>
        <div class="stat-change text-muted">沟通协作评分</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">评价列表</h3>
        <button class="btn btn-sm btn-outline" id="refresh-evals-btn">刷新</button>
      </div>
      <div class="card-body">
        <div class="evaluation-list">
          ${evaluationsData.map(evaluation => `
            <div class="evaluation-item" data-eval-id="${evaluation.id}">
              <div class="evaluation-header">
                <div class="evaluation-info">
                  <div class="evaluation-ticket">
                    <span class="badge badge-primary">${evaluation.ticketNumber}</span>
                    <span class="text-muted" style="margin-left: 0.5rem;">${evaluation.roomNumber}房</span>
                  </div>
                  <div class="evaluation-meta">
                    <span>评价人：${Utils.escapeHtml(evaluation.evaluatorName)}</span>
                    <span>维修人：${Utils.escapeHtml(evaluation.engineerName)}</span>
                    <span>${Utils.getRelativeTime(evaluation.createdAt)}</span>
                  </div>
                </div>
                <div class="evaluation-rating">
                  ${renderStars(evaluation.rating)}
                  <span class="rating-score">${evaluation.rating}分</span>
                </div>
              </div>
              
              <div class="evaluation-details">
                <div class="detail-item">
                  <span class="detail-label">及时性</span>
                  <span class="detail-value">${renderStars(evaluation.timeliness)} ${evaluation.timeliness}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">维修质量</span>
                  <span class="detail-value">${renderStars(evaluation.quality)} ${evaluation.quality}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">服务态度</span>
                  <span class="detail-value">${renderStars(evaluation.attitude)} ${evaluation.attitude}</span>
                </div>
              </div>
              
              ${evaluation.comment ? `
                <div class="evaluation-comment">
                  <div class="comment-label">评价内容</div>
                  <div class="comment-text">${Utils.escapeHtml(evaluation.comment)}</div>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function showEmptyStateElement(options) {
  return `
    <div class="empty-state">
      <div class="empty-icon">${options.icon}</div>
      <div class="empty-title">${options.title}</div>
      <div class="empty-description">${options.description}</div>
    </div>
  `;
}

function showErrorStateElement(options) {
  return `
    <div class="error-state">
      <div class="error-state-icon">⚠</div>
      <div class="error-state-content">
        <div class="error-state-title">${options.title}</div>
        <div class="error-state-message">${options.message}</div>
      </div>
    </div>
  `;
}

async function loadEvaluationsData() {
  evaluationsLoading = true;
  evaluationsError = null;
  renderCurrentPage();

  try {
    const result = await API.evaluations.getAll();
    evaluationsData = result.data;
  } catch (error) {
    evaluationsError = error.message || '加载评价数据失败';
    console.error('加载评价数据失败:', error);
  } finally {
    evaluationsLoading = false;
    renderCurrentPage();
  }
}

function bindEvaluationsEvents() {
  const refreshBtn = document.getElementById('refresh-evals-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadEvaluationsData();
      showToast('数据已刷新', 'info');
    });
  }

  const evalItems = document.querySelectorAll('[data-eval-id]');
  evalItems.forEach(item => {
    item.addEventListener('click', () => {
      const evalId = item.getAttribute('data-eval-id');
      const evaluation = evaluationsData.find(e => e.id === evalId);
      if (evaluation) {
        showEvaluationDetail(evaluation);
      }
    });
  });
}

function showEvaluationDetail(evaluation) {
  const content = `
    <div class="modal-header">
      <h3 class="modal-title">评价详情</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="detail-section">
        <h4>基本信息</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">工单编号</span>
            <span class="detail-value">${evaluation.ticketNumber}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">房间号</span>
            <span class="detail-value">${evaluation.roomNumber}房</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">评价人</span>
            <span class="detail-value">${Utils.escapeHtml(evaluation.evaluatorName)} (${Utils.getRoleName(evaluation.evaluatorRole)})</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">维修人员</span>
            <span class="detail-value">${Utils.escapeHtml(evaluation.engineerName)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">评价时间</span>
            <span class="detail-value">${Utils.formatDate(evaluation.createdAt)}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h4>评分详情</h4>
        <div class="rating-detail">
          <div class="rating-item">
            <span class="rating-label">综合评分</span>
            <div class="rating-stars">
              ${renderStars(evaluation.rating)}
              <span class="rating-score">${evaluation.rating}分</span>
            </div>
          </div>
          <div class="rating-item">
            <span class="rating-label">及时性</span>
            <div class="rating-stars">
              ${renderStars(evaluation.timeliness)}
              <span class="rating-score">${evaluation.timeliness}分</span>
            </div>
          </div>
          <div class="rating-item">
            <span class="rating-label">维修质量</span>
            <div class="rating-stars">
              ${renderStars(evaluation.quality)}
              <span class="rating-score">${evaluation.quality}分</span>
            </div>
          </div>
          <div class="rating-item">
            <span class="rating-label">服务态度</span>
            <div class="rating-stars">
              ${renderStars(evaluation.attitude)}
              <span class="rating-score">${evaluation.attitude}分</span>
            </div>
          </div>
        </div>
      </div>

      ${evaluation.comment ? `
        <div class="detail-section">
          <h4>评价内容</h4>
          <div class="comment-box">
            ${Utils.escapeHtml(evaluation.comment)}
          </div>
        </div>
      ` : ''}
    </div>
    <div class="modal-footer">
      <button class="btn btn-outline" data-close>关闭</button>
    </div>
  `;

  showModal(content);
}
