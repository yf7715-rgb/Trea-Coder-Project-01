const API_BASE = '/api';

let users = [];
let currentPage = 'dashboard';

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initFilters();
    loadUsers();
    loadPlansForSelect();
    loadDashboard();
});

async function loadPlansForSelect() {
    try {
        const response = await fetch(`${API_BASE}/plans`);
        const result = await response.json();
        if (result.success) {
            const select = document.getElementById('hazard-plan-id');
            select.innerHTML = '<option value="">无</option>' + 
                result.data.map(plan => 
                    `<option value="${plan.id}">${plan.title} (${plan.area})</option>`
                ).join('');
        }
    } catch (error) {
        console.error('加载巡查计划列表失败:', error);
    }
}

function showLoading() {
    document.getElementById('loading-overlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.remove('active');
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️'
    };
    
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, 3000);
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            const page = item.dataset.page;
            currentPage = page;
            
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            document.getElementById(`page-${page}`).classList.add('active');
            
            switch(page) {
                case 'dashboard':
                    loadDashboard();
                    break;
                case 'plans':
                    loadPlans();
                    break;
                case 'hazards':
                    loadHazards();
                    break;
                case 'overdue':
                    loadOverdue();
                    break;
            }
        });
    });
}

function initFilters() {
    document.getElementById('plan-status-filter').addEventListener('change', loadPlans);
    document.getElementById('plan-area-filter').addEventListener('input', loadPlans);
    
    document.getElementById('hazard-status-filter').addEventListener('change', loadHazards);
    document.getElementById('hazard-risk-filter').addEventListener('change', loadHazards);
    document.getElementById('hazard-person-filter').addEventListener('change', loadHazards);
    document.getElementById('hazard-area-filter').addEventListener('input', loadHazards);
}

async function loadUsers() {
    try {
        const response = await fetch(`${API_BASE}/users`);
        const result = await response.json();
        
        if (result.success) {
            users = result.data;
            
            const currentUserSelect = document.getElementById('currentUser');
            currentUserSelect.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name} (${u.roleName})</option>`
            ).join('');
            
            const inspectorSelect = document.getElementById('plan-inspector');
            inspectorSelect.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name}</option>`
            ).join('');
            
            const discovererSelect = document.getElementById('hazard-discoverer');
            discovererSelect.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name}</option>`
            ).join('');
            
            const responsibleSelect = document.getElementById('hazard-responsible');
            responsibleSelect.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name}</option>`
            ).join('');
            
            const personFilter = document.getElementById('hazard-person-filter');
            personFilter.innerHTML = '<option value="">全部</option>' + 
                users.map(u => `<option value="${u.name}">${u.name}</option>`).join('');
            
            const rectifyPerson = document.getElementById('rectify-person');
            rectifyPerson.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name}</option>`
            ).join('');
            
            const reviewPerson = document.getElementById('review-person');
            reviewPerson.innerHTML = users.map(u => 
                `<option value="${u.name}">${u.name}</option>`
            ).join('');
        }
    } catch (error) {
        console.error('加载用户失败:', error);
    }
}

async function loadDashboard() {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards/statistics/summary`);
        const result = await response.json();
        
        if (result.success) {
            const stats = result.data;
            document.getElementById('stat-total').textContent = stats.totalHazards;
            document.getElementById('stat-rectifying').textContent = stats.pendingRectification;
            document.getElementById('stat-reviewing').textContent = stats.pendingReview;
            document.getElementById('stat-overdue').textContent = stats.overdue;
            document.getElementById('stat-closed').textContent = stats.closed;
            
            const total = stats.highRisk + stats.mediumRisk + stats.lowRisk || 1;
            document.getElementById('risk-high').style.width = `${(stats.highRisk / total * 100)}%`;
            document.getElementById('risk-high-value').textContent = stats.highRisk;
            document.getElementById('risk-medium').style.width = `${(stats.mediumRisk / total * 100)}%`;
            document.getElementById('risk-medium-value').textContent = stats.mediumRisk;
            document.getElementById('risk-low').style.width = `${(stats.lowRisk / total * 100)}%`;
            document.getElementById('risk-low-value').textContent = stats.lowRisk;
        }
        
        await loadRecentHazards();
    } catch (error) {
        console.error('加载仪表盘失败:', error);
        showToast('加载数据失败', 'error');
    } finally {
        hideLoading();
    }
}

async function loadRecentHazards() {
    try {
        const response = await fetch(`${API_BASE}/hazards`);
        const result = await response.json();
        
        if (result.success) {
            const hazards = result.data.slice(0, 5);
            renderHazardList(hazards, 'recent-hazards-list', false);
        }
    } catch (error) {
        console.error('加载最近隐患失败:', error);
    }
}

function renderHazardList(hazards, containerId, showActions = true) {
    const container = document.getElementById(containerId);
    
    if (!hazards || hazards.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <h4>暂无数据</h4>
                <p>还没有隐患记录</p>
            </div>
        `;
        return;
    }
    
    const statusLabels = {
        rectifying: '整改中',
        pending_review: '待复验',
        closed: '已闭环',
        overdue: '逾期'
    };
    
    const riskLabels = {
        high: '高风险',
        medium: '中风险',
        low: '低风险'
    };
    
    const headerHtml = `
        <div class="table-header">
            <div>隐患信息</div>
            <div>区域</div>
            <div>风险等级</div>
            <div>责任人</div>
            <div>状态</div>
            ${showActions ? '<div>操作</div>' : ''}
        </div>
    `;
    
    const rowsHtml = hazards.map(hazard => `
        <div class="table-row">
            <div>
                <div><strong>${hazard.title}</strong></div>
                <div style="font-size: 0.8rem; color: #6b7280;">${hazard.id}</div>
            </div>
            <div>${hazard.area}</div>
            <div><span class="risk-badge risk-${hazard.riskLevel}">${riskLabels[hazard.riskLevel]}</span></div>
            <div>${hazard.responsiblePerson}</div>
            <div><span class="status-badge status-${hazard.status}">${statusLabels[hazard.status]}</span></div>
            ${showActions ? `
            <div class="actions">
                <button class="action-btn view" onclick="viewHazardDetail('${hazard.id}')">查看</button>
                <button class="action-btn edit" onclick="showHazardModal('${hazard.id}')">编辑</button>
                ${hazard.status === 'rectifying' || hazard.status === 'overdue' ? 
                    `<button class="action-btn rectify" onclick="showRectifyModal('${hazard.id}')">整改</button>` : ''}
                ${hazard.status === 'pending_review' ? 
                    `<button class="action-btn review" onclick="showReviewModal('${hazard.id}')">复验</button>` : ''}
            </div>
            ` : ''}
        </div>
    `).join('');
    
    container.innerHTML = headerHtml + rowsHtml;
}

async function loadPlans() {
    showLoading();
    try {
        const statusFilter = document.getElementById('plan-status-filter').value;
        const areaFilter = document.getElementById('plan-area-filter').value;
        
        let url = `${API_BASE}/plans`;
        const params = new URLSearchParams();
        if (statusFilter) params.append('status', statusFilter);
        if (areaFilter) params.append('area', areaFilter);
        if (params.toString()) url += '?' + params.toString();
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            renderPlanList(result.data);
        }
    } catch (error) {
        console.error('加载巡查计划失败:', error);
        showToast('加载数据失败', 'error');
    } finally {
        hideLoading();
    }
}

function renderPlanList(plans) {
    const container = document.getElementById('plans-list');
    
    if (!plans || plans.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📅</div>
                <h4>暂无巡查计划</h4>
                <p>点击"新建计划"创建第一个巡查计划</p>
            </div>
        `;
        return;
    }
    
    const statusLabels = {
        pending: '待执行',
        completed: '已完成'
    };
    
    const headerHtml = `
        <div class="table-header">
            <div>计划标题</div>
            <div>区域</div>
            <div>检查人</div>
            <div>计划日期</div>
            <div>状态</div>
            <div>操作</div>
        </div>
    `;
    
    const rowsHtml = plans.map(plan => `
        <div class="table-row">
            <div>
                <div><strong>${plan.title}</strong></div>
                <div style="font-size: 0.8rem; color: #6b7280;">${plan.id}</div>
            </div>
            <div>${plan.area}</div>
            <div>${plan.inspector}</div>
            <div>${plan.planDate}</div>
            <div><span class="status-badge status-${plan.status}">${statusLabels[plan.status]}</span></div>
            <div class="actions">
                <button class="action-btn edit" onclick="editPlan('${plan.id}')">编辑</button>
                <button class="action-btn delete" onclick="deletePlan('${plan.id}')">删除</button>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = headerHtml + rowsHtml;
}

function showPlanModal(planId = null) {
    document.getElementById('plan-form').reset();
    document.getElementById('plan-id').value = planId || '';
    document.getElementById('plan-modal-title').textContent = planId ? '编辑巡查计划' : '新建巡查计划';
    
    if (!planId) {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('plan-date').value = today;
    }
    
    openModal('plan-modal');
}

async function editPlan(planId) {
    try {
        const response = await fetch(`${API_BASE}/plans/${planId}`);
        const result = await response.json();
        
        if (result.success) {
            const plan = result.data;
            document.getElementById('plan-id').value = plan.id;
            document.getElementById('plan-title').value = plan.title;
            document.getElementById('plan-area').value = plan.area;
            document.getElementById('plan-date').value = plan.planDate;
            document.getElementById('plan-inspector').value = plan.inspector;
            document.getElementById('plan-description').value = plan.description || '';
            document.getElementById('plan-modal-title').textContent = '编辑巡查计划';
            openModal('plan-modal');
        }
    } catch (error) {
        console.error('加载计划详情失败:', error);
        showToast('加载数据失败', 'error');
    }
}

async function savePlan() {
    const planId = document.getElementById('plan-id').value;
    const title = document.getElementById('plan-title').value.trim();
    const area = document.getElementById('plan-area').value.trim();
    const planDate = document.getElementById('plan-date').value;
    const inspector = document.getElementById('plan-inspector').value;
    const description = document.getElementById('plan-description').value.trim();
    
    if (!title || !area || !planDate || !inspector) {
        showToast('请填写所有必填项', 'warning');
        return;
    }
    
    showLoading();
    try {
        const url = planId ? `${API_BASE}/plans/${planId}` : `${API_BASE}/plans`;
        const method = planId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                area,
                inspector,
                inspectorRole: '安全员',
                planDate,
                description,
                status: 'pending'
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast(planId ? '计划更新成功' : '计划创建成功', 'success');
            closeModal('plan-modal');
            loadPlans();
        } else {
            showToast(result.message || '操作失败', 'error');
        }
    } catch (error) {
        console.error('保存计划失败:', error);
        showToast('操作失败', 'error');
    } finally {
        hideLoading();
    }
}

async function deletePlan(planId) {
    if (!confirm('确定要删除这个巡查计划吗？')) {
        return;
    }
    
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/plans/${planId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('计划删除成功', 'success');
            loadPlans();
        } else {
            showToast(result.message || '删除失败', 'error');
        }
    } catch (error) {
        console.error('删除计划失败:', error);
        showToast('删除失败', 'error');
    } finally {
        hideLoading();
    }
}

async function loadHazards() {
    showLoading();
    try {
        const statusFilter = document.getElementById('hazard-status-filter').value;
        const riskFilter = document.getElementById('hazard-risk-filter').value;
        const personFilter = document.getElementById('hazard-person-filter').value;
        const areaFilter = document.getElementById('hazard-area-filter').value;
        
        let url = `${API_BASE}/hazards`;
        const params = new URLSearchParams();
        if (statusFilter) params.append('status', statusFilter);
        if (riskFilter) params.append('riskLevel', riskFilter);
        if (personFilter) params.append('responsiblePerson', personFilter);
        if (areaFilter) params.append('area', areaFilter);
        if (params.toString()) url += '?' + params.toString();
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            renderHazardList(result.data, 'hazards-list', true);
        }
    } catch (error) {
        console.error('加载隐患列表失败:', error);
        showToast('加载数据失败', 'error');
    } finally {
        hideLoading();
    }
}

async function showHazardModal(hazardId = null) {
    document.getElementById('hazard-form').reset();
    document.getElementById('hazard-id').value = hazardId || '';
    document.getElementById('hazard-modal-title').textContent = hazardId ? '编辑隐患' : '上报安全隐患';
    
    if (!hazardId) {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('hazard-discover-date').value = today;
        
        const deadline = new Date();
        deadline.setDate(deadline.getDate() + 7);
        document.getElementById('hazard-deadline').value = deadline.toISOString().split('T')[0];
    } else {
        showLoading();
        try {
            const response = await fetch(`${API_BASE}/hazards/${hazardId}`);
            const result = await response.json();
            if (result.success) {
                const hazard = result.data;
                document.getElementById('hazard-title').value = hazard.title || '';
                document.getElementById('hazard-area').value = hazard.area || '';
                document.getElementById('hazard-risk-level').value = hazard.riskLevel || 'medium';
                document.getElementById('hazard-discoverer').value = hazard.discoverer || '';
                document.getElementById('hazard-discover-date').value = hazard.discoverDate || '';
                document.getElementById('hazard-responsible').value = hazard.responsiblePerson || '';
                document.getElementById('hazard-deadline').value = hazard.deadline || '';
                document.getElementById('hazard-description').value = hazard.description || '';
                document.getElementById('hazard-plan-id').value = hazard.planId || '';
            }
        } catch (error) {
            console.error('加载隐患详情失败:', error);
        } finally {
            hideLoading();
        }
    }
    
    openModal('hazard-modal');
}

async function saveHazard() {
    const hazardId = document.getElementById('hazard-id').value;
    const planId = document.getElementById('hazard-plan-id').value || null;
    const title = document.getElementById('hazard-title').value.trim();
    const area = document.getElementById('hazard-area').value.trim();
    const riskLevel = document.getElementById('hazard-risk-level').value;
    const discoverer = document.getElementById('hazard-discoverer').value;
    const discoverDate = document.getElementById('hazard-discover-date').value;
    const responsiblePerson = document.getElementById('hazard-responsible').value;
    const deadline = document.getElementById('hazard-deadline').value;
    const description = document.getElementById('hazard-description').value.trim();
    
    if (!title || !area || !riskLevel || !discoverer || !discoverDate || !responsiblePerson || !deadline) {
        showToast('请填写所有必填项', 'warning');
        return;
    }
    
    showLoading();
    try {
        const isEdit = !!hazardId;
        const url = isEdit ? `${API_BASE}/hazards/${hazardId}` : `${API_BASE}/hazards`;
        const method = isEdit ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                planId,
                title,
                area,
                riskLevel,
                discoverer,
                discovererRole: '安全员',
                discoverDate,
                responsiblePerson,
                responsiblePersonRole: '施工班组长',
                deadline,
                description
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast(isEdit ? '隐患更新成功' : '隐患上报成功', 'success');
            closeModal('hazard-modal');
            loadHazards();
            loadDashboard();
        } else {
            showToast(result.message || '操作失败', 'error');
        }
    } catch (error) {
        console.error('保存隐患失败:', error);
        showToast('操作失败', 'error');
    } finally {
        hideLoading();
    }
}

async function viewHazardDetail(hazardId) {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards/${hazardId}`);
        const result = await response.json();
        
        if (result.success) {
            renderHazardDetail(result.data);
            openModal('hazard-detail-modal');
        }
    } catch (error) {
        console.error('加载隐患详情失败:', error);
        showToast('加载数据失败', 'error');
    } finally {
        hideLoading();
    }
}

function renderHazardDetail(hazard) {
    const container = document.getElementById('hazard-detail-content');
    
    const statusLabels = {
        rectifying: '整改中',
        pending_review: '待复验',
        closed: '已闭环',
        overdue: '逾期'
    };
    
    const rectStatusLabels = {
        pending_review: '待复验',
        approved: '已通过',
        rejected: '已驳回'
    };
    
    const riskLabels = {
        high: '高风险',
        medium: '中风险',
        low: '低风险'
    };
    
    let timelineHtml = '';
    if (hazard.rectifications && hazard.rectifications.length > 0) {
        timelineHtml = hazard.rectifications.map(r => `
            <div class="timeline-item">
                <div class="timeline-date">${r.submitDate} - 整改提交 (ID: ${r.id})</div>
                <div class="timeline-title">整改人: ${r.rectifier} | 状态: ${rectStatusLabels[r.status] || r.status}</div>
                <div class="timeline-content">${r.description}</div>
                ${r.rejectReason ? `<div class="timeline-content" style="color: #dc2626;">驳回原因: ${r.rejectReason}</div>` : ''}
            </div>
        `).join('');
    }
    
    if (hazard.reviews && hazard.reviews.length > 0) {
        timelineHtml += hazard.reviews.map(r => `
            <div class="timeline-item">
                <div class="timeline-date">${r.reviewDate} - 复验${r.result === 'pass' ? '通过' : '不通过'}</div>
                <div class="timeline-title">复验人: ${r.reviewer} | 整改ID: ${r.rectificationId}</div>
                <div class="timeline-content">${r.description}</div>
            </div>
        `).join('');
    }
    
    container.innerHTML = `
        <div class="detail-section">
            <h4>基本信息</h4>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">隐患编号</div>
                    <div class="detail-value">${hazard.id}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">关联计划</div>
                    <div class="detail-value">${hazard.planId || '无'}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">隐患标题</div>
                    <div class="detail-value">${hazard.title}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">所在区域</div>
                    <div class="detail-value">${hazard.area}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">风险等级</div>
                    <div class="detail-value"><span class="risk-badge risk-${hazard.riskLevel}">${riskLabels[hazard.riskLevel]}</span></div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">发现人</div>
                    <div class="detail-value">${hazard.discoverer}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">发现日期</div>
                    <div class="detail-value">${hazard.discoverDate}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">整改责任人</div>
                    <div class="detail-value">${hazard.responsiblePerson}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">整改截止日期</div>
                    <div class="detail-value">${hazard.deadline}</div>
                </div>
                <div class="detail-item" style="grid-column: span 2;">
                    <div class="detail-label">当前状态</div>
                    <div class="detail-value"><span class="status-badge status-${hazard.status}">${statusLabels[hazard.status]}</span></div>
                </div>
            </div>
        </div>
        
        <div class="detail-section">
            <h4>隐患描述</h4>
            <p style="color: #374151; line-height: 1.6;">${hazard.description || '无详细描述'}</p>
        </div>
        
        ${timelineHtml ? `
        <div class="detail-section">
            <h4>整改 & 复验记录</h4>
            <div class="timeline">
                <div class="timeline-item">
                    <div class="timeline-date">${hazard.discoverDate} - 隐患上报</div>
                    <div class="timeline-title">发现人: ${hazard.discoverer}</div>
                </div>
                ${timelineHtml}
            </div>
        </div>
        ` : ''}
    `;
}

function showRectifyModal(hazardId) {
    document.getElementById('rectify-form').reset();
    document.getElementById('rectify-hazard-id').value = hazardId;
    openModal('rectify-modal');
}

async function submitRectification() {
    const hazardId = document.getElementById('rectify-hazard-id').value;
    const rectifier = document.getElementById('rectify-person').value;
    const description = document.getElementById('rectify-description').value.trim();
    
    if (!rectifier || !description) {
        showToast('请填写所有必填项', 'warning');
        return;
    }
    
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards/${hazardId}/rectify`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                description,
                rectifier,
                rectifierRole: '施工班组长'
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('整改提交成功', 'success');
            closeModal('rectify-modal');
            loadHazards();
            loadDashboard();
        } else {
            showToast(result.message || '操作失败', 'error');
        }
    } catch (error) {
        console.error('提交整改失败:', error);
        showToast('操作失败', 'error');
    } finally {
        hideLoading();
    }
}

let currentReviewHazardId = null;
let currentRectificationId = null;

async function showReviewModal(hazardId) {
    currentReviewHazardId = hazardId;
    document.getElementById('review-form').reset();
    document.getElementById('review-hazard-id').value = hazardId;
    
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards/${hazardId}`);
        const result = await response.json();
        
        if (result.success && result.data.rectifications && result.data.rectifications.length > 0) {
            const pendingRectification = result.data.rectifications.find(r => r.status === 'pending_review');
            const rectification = pendingRectification || result.data.rectifications[0];
            currentRectificationId = rectification.id;
            document.getElementById('review-rectification-id').value = rectification.id;
        } else {
            showToast('未找到待复验的整改记录', 'warning');
            hideLoading();
            return;
        }
    } catch (error) {
        console.error('加载整改记录失败:', error);
        showToast('加载数据失败', 'error');
        hideLoading();
        return;
    } finally {
        hideLoading();
    }
    
    openModal('review-modal');
}

async function submitReview() {
    const hazardId = document.getElementById('review-hazard-id').value;
    const rectificationId = document.getElementById('review-rectification-id').value;
    const reviewer = document.getElementById('review-person').value;
    const result = document.getElementById('review-result').value;
    const description = document.getElementById('review-description').value.trim();
    
    if (!rectificationId || !reviewer || !result || !description) {
        showToast('请填写所有必填项', 'warning');
        return;
    }
    
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards/${hazardId}/review`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                rectificationId: rectificationId,
                result,
                description,
                reviewer,
                reviewerRole: '安全员'
            })
        });
        
        const resultData = await response.json();
        
        if (resultData.success) {
            showToast('复验完成', 'success');
            closeModal('review-modal');
            loadHazards();
            loadDashboard();
        } else {
            showToast(resultData.message || '操作失败', 'error');
        }
    } catch (error) {
        console.error('提交复验失败:', error);
        showToast('操作失败', 'error');
    } finally {
        hideLoading();
    }
}

async function loadOverdue() {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/hazards?status=overdue`);
        const result = await response.json();
        
        if (result.success) {
            renderHazardList(result.data, 'overdue-list', true);
        }
    } catch (error) {
        console.error('加载逾期隐患失败:', error);
        showToast('加载数据失败', 'error');
    } finally {
        hideLoading();
    }
}

document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});
