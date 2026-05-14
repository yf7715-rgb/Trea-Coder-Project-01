let sparePartsData = [];

function SparePartsPage() {
  const lowStockCount = sparePartsData.filter(p => p.isLowStock).length;

  return `
    ${lowStockCount > 0 ? `
      <div class="error-state" style="margin-bottom: 1.5rem;">
        <div class="error-state-icon">⚠</div>
        <div class="error-state-content">
          <div class="error-state-title">库存预警</div>
          <div class="error-state-message">有 ${lowStockCount} 种备件库存不足，请及时补货</div>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">备件管理</h3>
        <div class="action-buttons">
          <select class="filter-select" id="parts-category-filter">
            <option value="">全部分类</option>
            <option value="plumbing">水电维修</option>
            <option value="hvac">空调系统</option>
            <option value="electric">电器设备</option>
            <option value="furniture">家具设备</option>
            <option value="security">门锁安防</option>
          </select>
          ${Store.canManageSpareParts() ? `
            <button class="btn btn-primary" id="add-part-btn">➕ 新增备件</button>
          ` : ''}
        </div>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>备件编号</th>
                <th>名称</th>
                <th>分类</th>
                <th>库存</th>
                <th>最低库存</th>
                <th>单价</th>
                <th>供应商</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="parts-table-body">
              ${renderPartsTable()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderPartsTable(filterCategory = '') {
  let parts = [...sparePartsData];

  if (filterCategory) {
    parts = parts.filter(p => p.category === filterCategory);
  }

  if (parts.length === 0) {
    return `
      <tr>
        <td colspan="9">
          <div class="empty-state" style="padding: 2rem 1rem;">
            <div class="empty-icon" style="font-size: 2rem;">📦</div>
            <div class="empty-title" style="font-size: 1rem;">暂无备件</div>
            <div class="empty-description">${Store.canManageSpareParts() ? '点击右上角按钮添加新备件' : '联系店长添加备件'}</div>
          </div>
        </td>
      </tr>
    `;
  }

  return parts.map(p => `
    <tr>
      <td style="font-weight: 500;">${p.code}</td>
      <td>${Utils.escapeHtml(p.name)}</td>
      <td>${Utils.getCategoryName(p.category)}</td>
      <td style="color: ${p.isLowStock ? 'var(--danger)' : 'inherit'}; font-weight: ${p.isLowStock ? '600' : 'normal'};">
        ${p.stock} ${p.unit}
      </td>
      <td>${p.minStock} ${p.unit}</td>
      <td>${Utils.formatCurrency(p.unitPrice)}</td>
      <td>
        <div>${Utils.escapeHtml(p.supplier)}</div>
        ${p.supplierPhone ? `<div class="text-sm text-muted">${p.supplierPhone}</div>` : ''}
      </td>
      <td>
        <span class="badge ${p.isLowStock ? 'priority-urgent' : 'priority-low'}">
          ${p.isLowStock ? '库存不足' : '正常'}
        </span>
      </td>
      <td>
        ${Store.canManageSpareParts() ? `
          <div class="action-buttons">
            <button class="btn btn-sm btn-outline" data-adjust-stock="${p.id}">调整库存</button>
          </div>
        ` : '-'}
      </td>
    </tr>
  `).join('');
}

async function loadSparePartsData() {
  try {
    const result = await API.spareParts.getAll();
    sparePartsData = result.data;
    renderCurrentPage();
  } catch (error) {
    console.error('加载备件失败:', error);
    showToast(error.message || '加载失败', 'error');
  }
}

function bindSparePartsEvents() {
  const categoryFilter = document.getElementById('parts-category-filter');
  if (categoryFilter) {
    categoryFilter.addEventListener('change', () => {
      const tbody = document.getElementById('parts-table-body');
      if (tbody) {
        tbody.innerHTML = renderPartsTable(categoryFilter.value);
        bindSparePartsEvents();
      }
    });
  }

  const addBtn = document.getElementById('add-part-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      openAddPartModal();
    });
  }

  document.querySelectorAll('[data-adjust-stock]').forEach(btn => {
    btn.addEventListener('click', () => {
      const partId = btn.getAttribute('data-adjust-stock');
      openAdjustStockModal(partId);
    });
  });
}

function openAddPartModal() {
  const content = `
    <div class="modal-header">
      <h3 class="modal-title">新增备件</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <form id="add-part-form">
        <div class="form-group">
          <label class="form-label">备件编号 *</label>
          <input type="text" class="form-input" id="part-code" placeholder="例如：AC-001" required>
        </div>
        <div class="form-group">
          <label class="form-label">备件名称 *</label>
          <input type="text" class="form-input" id="part-name" placeholder="备件名称" required>
        </div>
        <div class="form-group">
          <label class="form-label">分类 *</label>
          <select class="form-input" id="part-category" required>
            <option value="">请选择分类</option>
            <option value="plumbing">水电维修</option>
            <option value="hvac">空调系统</option>
            <option value="electric">电器设备</option>
            <option value="furniture">家具设备</option>
            <option value="security">门锁安防</option>
            <option value="other">其他</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">单位 *</label>
          <input type="text" class="form-input" id="part-unit" placeholder="个、只、台、套等" required>
        </div>
        <div class="form-group">
          <label class="form-label">初始库存</label>
          <input type="number" class="form-input" id="part-stock" value="0" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">最低库存</label>
          <input type="number" class="form-input" id="part-min-stock" value="0" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">单价（元）</label>
          <input type="number" class="form-input" id="part-price" value="0" min="0" step="0.01">
        </div>
        <div class="form-group">
          <label class="form-label">供应商</label>
          <input type="text" class="form-input" id="part-supplier" placeholder="供应商名称">
        </div>
        <div class="form-group">
          <label class="form-label">供应商电话</label>
          <input type="text" class="form-input" id="part-supplier-phone" placeholder="联系电话">
        </div>
        <div class="form-group">
          <label class="form-label">描述</label>
          <textarea class="form-input" id="part-desc" rows="2" placeholder="备件描述"></textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-part-btn">保存</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-part-btn');
  submitBtn.addEventListener('click', async () => {
    const data = {
      code: document.getElementById('part-code').value.trim(),
      name: document.getElementById('part-name').value.trim(),
      category: document.getElementById('part-category').value,
      unit: document.getElementById('part-unit').value.trim(),
      stock: parseInt(document.getElementById('part-stock').value) || 0,
      minStock: parseInt(document.getElementById('part-min-stock').value) || 0,
      maxStock: 100,
      unitPrice: parseFloat(document.getElementById('part-price').value) || 0,
      supplier: document.getElementById('part-supplier').value.trim(),
      supplierPhone: document.getElementById('part-supplier-phone').value.trim(),
      description: document.getElementById('part-desc').value.trim()
    };

    if (!data.code || !data.name || !data.category || !data.unit) {
      showToast('请填写必填项', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '保存中...';

    try {
      await API.spareParts.create(data);
      showToast('备件添加成功', 'success');
      closeModal(modal);
      await loadSparePartsData();
      Router.navigate('spare-parts');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '保存';
    }
  });
}

function openAdjustStockModal(partId) {
  const part = sparePartsData.find(p => p.id === partId);
  if (!part) return;

  const content = `
    <div class="modal-header">
      <h3 class="modal-title">调整库存 - ${part.name}</h3>
      <button class="modal-close" data-close>✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">当前库存</label>
        <div class="text-sm text-muted">${part.stock} ${part.unit}</div>
      </div>
      <div class="form-group">
        <label class="form-label">调整数量 *</label>
        <div style="display: flex; gap: 0.5rem; align-items: center;">
          <select class="form-input" id="stock-adjust-type" style="width: 100px;">
            <option value="in">入库</option>
            <option value="out">出库</option>
          </select>
          <input type="number" class="form-input" id="stock-adjust-qty" value="1" min="1" step="1" placeholder="数量">
          <span>${part.unit}</span>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">调整原因</label>
        <input type="text" class="form-input" id="stock-adjust-reason" placeholder="可选，填写调整原因">
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" data-close>取消</button>
      <button class="btn btn-primary" id="submit-adjust-btn">确认调整</button>
    </div>
  `;

  const modal = showModal(content);

  const submitBtn = document.getElementById('submit-adjust-btn');
  submitBtn.addEventListener('click', async () => {
    const type = document.getElementById('stock-adjust-type').value;
    const qty = parseInt(document.getElementById('stock-adjust-qty').value);
    const reason = document.getElementById('stock-adjust-reason').value;

    if (!qty || qty <= 0) {
      showToast('请输入有效数量', 'warning');
      return;
    }

    const quantity = type === 'in' ? qty : -qty;

    if (type === 'out' && (part.stock + quantity) < 0) {
      showToast('库存不足', 'warning');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '处理中...';

    try {
      await API.spareParts.adjustStock(partId, quantity, reason);
      showToast('库存调整成功', 'success');
      closeModal(modal);
      await loadSparePartsData();
      Router.navigate('spare-parts');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '确认调整';
    }
  });
}
