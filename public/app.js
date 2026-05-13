const API_BASE = '/api';

const App = {
    currentUser: { name: '王管理员', role: '系统管理员' },
    data: { registrations: [], tasks: [], matches: [], claims: [], stats: {} },
    
    async init() {
        document.getElementById('loading-screen').style.display = 'none';
        this.setupEventListeners();
        await this.loadInitialData();
        this.router();
        window.addEventListener('hashchange', () => this.router());
    },

    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.dataset.navigate) {
                e.preventDefault();
                location.hash = e.target.dataset.navigate;
            }
        });
    },

    async loadInitialData() {
        try {
            const [stats, registrations, tasks, matches, claims] = await Promise.all([
                this.fetch('/stats'),
                this.fetch('/registrations'),
                this.fetch('/tasks'),
                this.fetch('/matches'),
                this.fetch('/claims')
            ]);
            this.data = { stats, registrations, tasks, matches, claims };
        } catch (err) {
            console.error('加载数据失败:', err);
        }
    },

    async fetch(url, options = {}) {
        const response = await fetch(API_BASE + url, {
            headers: { 'Content-Type': 'application/json' },
            ...options,
            body: options.body ? JSON.stringify(options.body) : undefined
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || '请求失败');
        }
        return response.json();
    },

    router() {
        const hash = location.hash.slice(1) || '/dashboard';
        const hashParts = hash.split('?');
        const cleanPath = hashParts[0];
        const [path, ...params] = cleanPath.split('/').filter(Boolean);
        
        this.closeSidebar();
        
        switch (path) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'registrations':
                if (params[0] === 'new') {
                    this.renderRegistrationForm();
                } else if (params[0] === 'edit' && params[1]) {
                    this.renderRegistrationForm(params[1]);
                } else if (params[0]) {
                    this.renderRegistrationDetail(params[0]);
                } else {
                    this.renderRegistrationsList();
                }
                break;
            case 'tasks':
                if (params[0] === 'new') {
                    this.renderTaskForm();
                } else if (params[0] === 'edit' && params[1]) {
                    this.renderTaskForm(params[1]);
                } else if (params[0]) {
                    this.renderTaskDetail(params[0]);
                } else {
                    this.renderTasksList();
                }
                break;
            case 'matches':
                this.renderMatchesList();
                break;
            case 'claims':
                if (params[0] === 'new') {
                    this.renderClaimForm();
                } else if (params[0] === 'edit' && params[1]) {
                    this.renderClaimForm(params[1]);
                } else if (params[0]) {
                    this.renderClaimDetail(params[0]);
                } else {
                    this.renderClaimsList();
                }
                break;
            default:
                this.renderDashboard();
        }
    },

    getLayout(pageTitle) {
        return `
            <div class="app-container">
                ${this.getSidebar()}
                <div class="main-content">
                    ${this.getTopbar(pageTitle)}
                    <div class="content-area" id="page-content"></div>
                </div>
                <div class="sidebar-overlay" id="sidebar-overlay" onclick="App.closeSidebar()"></div>
            </div>
            <div id="toast-container"></div>
            <div id="modal-container"></div>
        `;
    },

    getSidebar() {
        const activeRoute = location.hash.slice(1).split('/')[1] || 'dashboard';
        const navItems = [
            { id: 'dashboard', label: '仪表板', icon: '📊', route: '/dashboard' },
            { id: 'registrations', label: '遗失登记', icon: '📝', route: '/registrations' },
            { id: 'tasks', label: '查找任务', icon: '🔍', route: '/tasks' },
            { id: 'matches', label: '候选匹配', icon: '🎯', route: '/matches' },
            { id: 'claims', label: '赔付管理', icon: '💰', route: '/claims' }
        ];

        return `
            <aside class="sidebar" id="sidebar">
                <div class="sidebar-header">
                    <h1>行李协同系统</h1>
                    <p>Baggage Tracking System</p>
                </div>
                <nav class="sidebar-nav">
                    <div class="nav-section">
                        <div class="nav-section-title">工作台</div>
                        ${navItems.map(item => `
                            <a class="nav-item ${activeRoute === item.id || (!activeRoute && item.id === 'dashboard') ? 'active' : ''}" 
                               data-navigate="${item.route}">
                                <span class="nav-item-icon">${item.icon}</span>
                                <span>${item.label}</span>
                            </a>
                        `).join('')}
                    </div>
                </nav>
                <div class="sidebar-footer">
                    <div class="user-avatar">${this.currentUser.name.charAt(0)}</div>
                    <div class="user-info">
                        <h3>${this.currentUser.name}</h3>
                        <p>${this.currentUser.role}</p>
                    </div>
                </div>
            </aside>
        `;
    },

    getTopbar(pageTitle) {
        return `
            <header class="topbar">
                <div class="topbar-left">
                    <button class="menu-toggle" onclick="App.toggleSidebar()">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <line x1="3" y1="6" x2="21" y2="6"></line>
                            <line x1="3" y1="18" x2="21" y2="18"></line>
                        </svg>
                    </button>
                    <h2 class="page-title">${pageTitle}</h2>
                </div>
                <div class="topbar-right">
                    <span class="role-badge">${this.currentUser.role}</span>
                </div>
            </header>
        `;
    },

    toggleSidebar() {
        document.getElementById('sidebar')?.classList.toggle('open');
        document.getElementById('sidebar-overlay')?.classList.toggle('show');
    },

    closeSidebar() {
        document.getElementById('sidebar')?.classList.remove('open');
        document.getElementById('sidebar-overlay')?.classList.remove('show');
    },

    async renderDashboard() {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('仪表板');
        
        const content = document.getElementById('page-content');
        const stats = this.data.stats || {};
        
        const recentRegistrations = (this.data.registrations || []).slice(0, 5);
        const recentTasks = (this.data.tasks || []).slice(0, 5);
        
        content.innerHTML = `
            <div class="dashboard-grid">
                <div class="stat-card">
                    <div class="stat-card-header">
                        <span class="stat-card-title">总登记数</span>
                        <div class="stat-card-icon" style="background: #dbeafe;">📋</div>
                    </div>
                    <div class="stat-card-value primary">${stats.totalRegistrations || 0}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-header">
                        <span class="stat-card-title">查找中</span>
                        <div class="stat-card-icon" style="background: #fef3c7;">🔍</div>
                    </div>
                    <div class="stat-card-value warning">${stats.searching || 0}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-header">
                        <span class="stat-card-title">已找到</span>
                        <div class="stat-card-icon" style="background: #d1fae5;">✅</div>
                    </div>
                    <div class="stat-card-value success">${stats.found || 0}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-header">
                        <span class="stat-card-title">赔付处理中</span>
                        <div class="stat-card-icon" style="background: #fce7f3;">💰</div>
                    </div>
                    <div class="stat-card-value accent">${stats.claiming || 0}</div>
                </div>
            </div>

            <div class="recent-section">
                <div class="section-header">
                    <h2>最近登记</h2>
                    <a class="view-all" data-navigate="/registrations">查看全部 →</a>
                </div>
                ${recentRegistrations.length > 0 ? this.getRegistrationsTable(recentRegistrations, true) : this.getEmptyState('暂无登记记录', '点击右上角"新建登记"开始')}
            </div>

            <div class="recent-section">
                <div class="section-header">
                    <h2>待办任务</h2>
                    <a class="view-all" data-navigate="/tasks">查看全部 →</a>
                </div>
                ${recentTasks.length > 0 ? this.getTasksTable(recentTasks, true) : this.getEmptyState('暂无待办任务', '所有任务已完成')}
            </div>
        `;
    },

    async renderRegistrationsList() {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('遗失登记');
        
        const content = document.getElementById('page-content');
        
        try {
            const registrations = await this.fetch('/registrations');
            this.data.registrations = registrations;
            
            content.innerHTML = `
                <div class="page-header">
                    <h1>遗失登记列表</h1>
                    <button class="btn btn-primary" data-navigate="/registrations/new">+ 新建登记</button>
                </div>
                
                <div class="filters-bar">
                    <input type="text" class="search-input" id="reg-search" placeholder="搜索旅客姓名、航班号、行李牌..." oninput="App.filterRegistrations()">
                    <select class="select-input" id="reg-status-filter" onchange="App.filterRegistrations()">
                        <option value="">全部状态</option>
                        <option value="pending">待处理</option>
                        <option value="searching">查找中</option>
                        <option value="matching">匹配中</option>
                        <option value="found">已找到</option>
                        <option value="claiming">赔付中</option>
                        <option value="closed">已关闭</option>
                    </select>
                </div>
                
                <div class="data-table-container" id="reg-table-container">
                    ${registrations.length > 0 ? this.getRegistrationsTable(registrations) : this.getEmptyState('暂无登记记录', '点击右上角"新建登记"开始')}
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载登记列表失败', err.message);
        }
    },

    async filterRegistrations() {
        const search = document.getElementById('reg-search')?.value || '';
        const status = document.getElementById('reg-status-filter')?.value || '';
        
        let url = '/registrations';
        const params = [];
        if (search) params.push(`search=${encodeURIComponent(search)}`);
        if (status) params.push(`status=${encodeURIComponent(status)}`);
        if (params.length) url += '?' + params.join('&');
        
        try {
            const registrations = await this.fetch(url);
            const container = document.getElementById('reg-table-container');
            container.innerHTML = registrations.length > 0 
                ? this.getRegistrationsTable(registrations) 
                : this.getEmptyState('未找到匹配的登记记录', '尝试调整筛选条件');
        } catch (err) {
            this.showToast('筛选失败', 'error');
        }
    },

    getRegistrationsTable(registrations, compact = false) {
        return `
            <table class="list-table">
                <thead>
                    <tr>
                        <th>旅客</th>
                        <th>航班号</th>
                        <th>行李牌</th>
                        <th>预估价值</th>
                        <th>状态</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${registrations.map(r => `
                        <tr>
                            <td>
                                <div style="font-weight: 500;">${r.passengerName}</div>
                                <div style="font-size: 0.75rem; color: var(--color-text-muted);">${r.passengerPhone}</div>
                            </td>
                            <td>
                                <div style="font-weight: 500;">${r.flightNumber}</div>
                                <div style="font-size: 0.75rem; color: var(--color-text-muted);">${r.flightDate || '-'}</div>
                            </td>
                            <td>${r.baggageTag || '-'}</td>
                            <td>¥${(r.estimatedValue || 0).toLocaleString()}</td>
                            <td>${this.getStatusBadge(r.status)}</td>
                            <td>
                                <span class="action-link" data-navigate="/registrations/${r.id}">查看</span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    async renderRegistrationDetail(id) {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('登记详情');
        
        const content = document.getElementById('page-content');
        
        try {
            const registration = await this.fetch(`/registrations/${id}`);
            const [tasks, matches, claims] = await Promise.all([
                this.fetch(`/tasks?registrationId=${id}`),
                this.fetch(`/matches?registrationId=${id}`),
                this.fetch(`/claims?registrationId=${id}`)
            ]);
            
            content.innerHTML = `
                <div class="page-header">
                    <button class="btn btn-secondary" data-navigate="/registrations">← 返回列表</button>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary" data-navigate="/registrations/edit/${id}">编辑</button>
                        <button class="btn btn-primary" onclick="App.showStatusModal('${id}', '${registration.status}')">变更状态</button>
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>${registration.passengerName} - ${registration.baggageTag}</h2>
                            <p>${registration.flightNumber} | ${registration.departureCity} → ${registration.arrivalCity}</p>
                        </div>
                        ${this.getStatusBadge(registration.status)}
                    </div>
                    <div class="detail-body">
                        <div class="detail-grid">
                            <div class="detail-section">
                                <h3>旅客信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">姓名</span>
                                        <span class="detail-item-value">${registration.passengerName}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">联系电话</span>
                                        <span class="detail-item-value">${registration.passengerPhone}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">电子邮箱</span>
                                        <span class="detail-item-value">${registration.passengerEmail || '-'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>航班信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">航班号</span>
                                        <span class="detail-item-value">${registration.flightNumber}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">航班日期</span>
                                        <span class="detail-item-value">${registration.flightDate || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">航线</span>
                                        <span class="detail-item-value">${registration.departureCity} → ${registration.arrivalCity}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>行李特征</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">行李牌</span>
                                        <span class="detail-item-value">${registration.baggageTag}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">类型</span>
                                        <span class="detail-item-value">${registration.baggageType || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">颜色</span>
                                        <span class="detail-item-value">${registration.baggageColor || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">材质</span>
                                        <span class="detail-item-value">${registration.baggageMaterial || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">尺寸</span>
                                        <span class="detail-item-value">${registration.baggageSize || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">品牌</span>
                                        <span class="detail-item-value">${registration.baggageBrand || '-'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>其他信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">预估价值</span>
                                        <span class="detail-item-value">¥${(registration.estimatedValue || 0).toLocaleString()}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">登记地点</span>
                                        <span class="detail-item-value">${registration.location || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">经办人</span>
                                        <span class="detail-item-value">${registration.handler || '-'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        ${registration.baggageFeatures || registration.contents || registration.notes ? `
                        <div style="margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--color-border);">
                            ${registration.baggageFeatures ? `
                            <div class="detail-section" style="margin-bottom: 16px;">
                                <h3>行李特征描述</h3>
                                <p style="color: var(--color-text); line-height: 1.7;">${registration.baggageFeatures}</p>
                            </div>
                            ` : ''}
                            ${registration.contents ? `
                            <div class="detail-section" style="margin-bottom: 16px;">
                                <h3>物品清单</h3>
                                <p style="color: var(--color-text); line-height: 1.7;">${registration.contents}</p>
                            </div>
                            ` : ''}
                            ${registration.notes ? `
                            <div class="detail-section">
                                <h3>备注</h3>
                                <p style="color: var(--color-text); line-height: 1.7;">${registration.notes}</p>
                            </div>
                            ` : ''}
                        </div>
                        ` : ''}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>相关任务</h2>
                        </div>
                        <button class="btn btn-sm btn-secondary" data-navigate="/tasks/new?reg=${id}">+ 新建任务</button>
                    </div>
                    <div class="detail-body" style="padding: 0;">
                        ${tasks.length > 0 ? this.getTasksTable(tasks) : this.getEmptyState('暂无相关任务', '点击上方按钮创建任务')}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>匹配记录</h2>
                        </div>
                    </div>
                    <div class="detail-body" style="padding: 0;">
                        ${matches.length > 0 ? this.getMatchesTable(matches) : this.getEmptyState('暂无匹配记录', '系统将自动匹配相似行李')}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>赔付记录</h2>
                        </div>
                        ${['found', 'claiming', 'closed'].includes(registration.status) ? `
                        <button class="btn btn-sm btn-secondary" data-navigate="/claims/new?reg=${id}">+ 新建赔付</button>
                        ` : ''}
                    </div>
                    <div class="detail-body" style="padding: 0;">
                        ${claims.length > 0 ? this.getClaimsTable(claims) : this.getEmptyState('暂无赔付记录', '行李确认无法找回后可申请赔付')}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>快捷操作</h2>
                        </div>
                    </div>
                    <div class="detail-body">
                        <div class="quick-actions">
                            <button class="btn btn-secondary btn-sm" onclick="App.sendNotification('${id}', '${registration.passengerName}', '${registration.passengerPhone}')">发送短信通知</button>
                            <button class="btn btn-secondary btn-sm" data-navigate="/tasks/new?reg=${id}">创建查找任务</button>
                            ${['pending', 'searching', 'matching'].includes(registration.status) ? `
                            <button class="btn btn-secondary btn-sm" onclick="App.showPickupModal('${id}', '${registration.passengerName}', '${registration.passengerPhone}')">确认领取</button>
                            ` : ''}
                            ${['pending', 'searching', 'matching', 'found', 'claiming'].includes(registration.status) && claims.length === 0 ? `
                            <button class="btn btn-secondary btn-sm" data-navigate="/claims/new?reg=${id}">申请赔付</button>
                            ` : ''}
                            ${registration.status === 'found' ? `
                            <button class="btn btn-secondary btn-sm" onclick="App.closeRegistration('${id}')">关闭登记</button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载详情失败', err.message);
        }
    },

    async renderRegistrationForm(editId = null) {
        const app = document.getElementById('app');
        const isEdit = !!editId;
        app.innerHTML = this.getLayout(isEdit ? '编辑登记' : '新建登记');
        
        const content = document.getElementById('page-content');
        let formData = {};
        
        if (isEdit) {
            try {
                formData = await this.fetch(`/registrations/${editId}`);
            } catch (err) {
                content.innerHTML = this.getErrorState('加载数据失败', err.message);
                return;
            }
        }

        content.innerHTML = `
            <div class="page-header">
                <button class="btn btn-secondary" data-navigate="/registrations">← 返回</button>
            </div>

            <div class="form-container">
                <div class="form-header">
                    <h1>${isEdit ? '编辑遗失登记' : '新建遗失登记'}</h1>
                    <p>${isEdit ? '修改现有登记信息' : '记录旅客遗失行李的详细信息'}</p>
                </div>

                <form id="registration-form" onsubmit="App.submitRegistration(event, ${isEdit ? `'${editId}'` : 'null'})">
                    <div class="form-section">
                        <h3 class="form-section-title">旅客信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">旅客姓名</label>
                                <input type="text" class="form-input" name="passengerName" value="${formData.passengerName || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">联系电话</label>
                                <input type="tel" class="form-input" name="passengerPhone" value="${formData.passengerPhone || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">电子邮箱</label>
                                <input type="email" class="form-input" name="passengerEmail" value="${formData.passengerEmail || ''}">
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">航班信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">航班号</label>
                                <input type="text" class="form-input" name="flightNumber" value="${formData.flightNumber || ''}" required placeholder="例如：MU5101">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">航班日期</label>
                                <input type="date" class="form-input" name="flightDate" value="${formData.flightDate || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">出发城市</label>
                                <input type="text" class="form-input" name="departureCity" value="${formData.departureCity || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">到达城市</label>
                                <input type="text" class="form-input" name="arrivalCity" value="${formData.arrivalCity || ''}" required>
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">行李信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">行李牌号码</label>
                                <input type="text" class="form-input" name="baggageTag" value="${formData.baggageTag || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">行李类型</label>
                                <select class="form-input" name="baggageType">
                                    <option value="">请选择</option>
                                    <option value="托运" ${formData.baggageType === '托运' ? 'selected' : ''}>托运行李</option>
                                    <option value="手提" ${formData.baggageType === '手提' ? 'selected' : ''}>手提行李</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">颜色</label>
                                <input type="text" class="form-input" name="baggageColor" value="${formData.baggageColor || ''}" placeholder="例如：黑色、蓝色">
                            </div>
                            <div class="form-group">
                                <label class="form-label">材质</label>
                                <select class="form-input" name="baggageMaterial">
                                    <option value="">请选择</option>
                                    <option value="硬壳" ${formData.baggageMaterial === '硬壳' ? 'selected' : ''}>硬壳</option>
                                    <option value="布面" ${formData.baggageMaterial === '布面' ? 'selected' : ''}>布面</option>
                                    <option value="皮革" ${formData.baggageMaterial === '皮革' ? 'selected' : ''}>皮革</option>
                                    <option value="其他" ${formData.baggageMaterial === '其他' ? 'selected' : ''}>其他</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">尺寸</label>
                                <select class="form-input" name="baggageSize">
                                    <option value="">请选择</option>
                                    <option value="20寸" ${formData.baggageSize === '20寸' ? 'selected' : ''}>20寸</option>
                                    <option value="24寸" ${formData.baggageSize === '24寸' ? 'selected' : ''}>24寸</option>
                                    <option value="26寸" ${formData.baggageSize === '26寸' ? 'selected' : ''}>26寸</option>
                                    <option value="28寸" ${formData.baggageSize === '28寸' ? 'selected' : ''}>28寸</option>
                                    <option value="30寸以上" ${formData.baggageSize === '30寸以上' ? 'selected' : ''}>30寸以上</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">品牌</label>
                                <input type="text" class="form-input" name="baggageBrand" value="${formData.baggageBrand || ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">预估价值（元）</label>
                                <input type="number" class="form-input" name="estimatedValue" value="${formData.estimatedValue || ''}" min="0">
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">详细描述</h3>
                        <div class="form-grid">
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">行李特征</label>
                                <textarea class="form-input form-textarea" name="baggageFeatures" placeholder="描述行李的独特特征，如：有拉杆、四轮、侧面有红色标签...">${formData.baggageFeatures || ''}</textarea>
                            </div>
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">物品清单</label>
                                <textarea class="form-input form-textarea" name="contents" placeholder="列出行李中的主要物品...">${formData.contents || ''}</textarea>
                            </div>
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">备注</label>
                                <textarea class="form-input form-textarea" name="notes" placeholder="其他需要记录的信息...">${formData.notes || ''}</textarea>
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">处理信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label">登记地点</label>
                                <input type="text" class="form-input" name="location" value="${formData.location || ''}" placeholder="例如：浦东机场T1">
                            </div>
                            <div class="form-group">
                                <label class="form-label">经办人</label>
                                <input type="text" class="form-input" name="handler" value="${formData.handler || this.currentUser.name}">
                            </div>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" data-navigate="/registrations">取消</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? '保存修改' : '提交登记'}</button>
                    </div>
                </form>
            </div>
        `;
    },

    async submitRegistration(event, editId) {
        event.preventDefault();
        const form = event.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        data.estimatedValue = data.estimatedValue ? parseInt(data.estimatedValue) : 0;

        try {
            let result;
            if (editId) {
                result = await this.fetch(`/registrations/${editId}`, { method: 'PUT', body: data });
                this.showToast('登记信息已更新', 'success');
            } else {
                result = await this.fetch('/registrations', { method: 'POST', body: data });
                this.showToast('登记成功', 'success');
            }
            location.hash = `/registrations/${result.id}`;
        } catch (err) {
            this.showToast(err.message || '提交失败', 'error');
        }
    },

    async renderTasksList() {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('查找任务');
        
        const content = document.getElementById('page-content');
        
        try {
            const tasks = await this.fetch('/tasks');
            this.data.tasks = tasks;
            
            content.innerHTML = `
                <div class="page-header">
                    <h1>查找任务列表</h1>
                    <button class="btn btn-primary" data-navigate="/tasks/new">+ 新建任务</button>
                </div>
                
                <div class="filters-bar">
                    <input type="text" class="search-input" id="task-search" placeholder="搜索任务标题、负责人..." oninput="App.filterTasks()">
                    <select class="select-input" id="task-status-filter" onchange="App.filterTasks()">
                        <option value="">全部状态</option>
                        <option value="pending">待处理</option>
                        <option value="in_progress">进行中</option>
                        <option value="completed">已完成</option>
                    </select>
                </div>
                
                <div class="data-table-container" id="task-table-container">
                    ${tasks.length > 0 ? this.getTasksTable(tasks) : this.getEmptyState('暂无任务', '点击右上角"新建任务"开始')}
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载任务列表失败', err.message);
        }
    },

    async filterTasks() {
        const search = document.getElementById('task-search')?.value || '';
        const status = document.getElementById('task-status-filter')?.value || '';
        
        try {
            let tasks = await this.fetch('/tasks');
            if (status) {
                tasks = tasks.filter(t => t.status === status);
            }
            if (search) {
                const s = search.toLowerCase();
                tasks = tasks.filter(t => 
                    t.title.toLowerCase().includes(s) ||
                    (t.assignee && t.assignee.toLowerCase().includes(s))
                );
            }
            const container = document.getElementById('task-table-container');
            container.innerHTML = tasks.length > 0 
                ? this.getTasksTable(tasks) 
                : this.getEmptyState('未找到匹配的任务', '尝试调整筛选条件');
        } catch (err) {
            this.showToast('筛选失败', 'error');
        }
    },

    getTasksTable(tasks, compact = false) {
        return `
            <table class="list-table">
                <thead>
                    <tr>
                        <th>任务</th>
                        <th>类型</th>
                        <th>负责人</th>
                        <th>截止日期</th>
                        <th>优先级</th>
                        <th>状态</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${tasks.map(t => `
                        <tr>
                            <td>
                                <div style="font-weight: 500;">${t.title}</div>
                                <div style="font-size: 0.75rem; color: var(--color-text-muted);">${t.description ? t.description.substring(0, 50) + '...' : '-'}</div>
                            </td>
                            <td>${t.type === 'search' ? '查找' : t.type === 'delivery' ? '配送' : t.type || '-'}</td>
                            <td>${t.assignee || '-'}</td>
                            <td>${t.dueDate || '-'}</td>
                            <td>${this.getPriorityBadge(t.priority)}</td>
                            <td>${this.getTaskStatusBadge(t.status)}</td>
                            <td>
                                <span class="action-link" data-navigate="/tasks/${t.id}">查看</span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    async renderTaskDetail(id) {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('任务详情');
        
        const content = document.getElementById('page-content');
        
        try {
            const task = await this.fetch(`/tasks/${id}`);
            
            let registration = null;
            if (task.registrationId) {
                try {
                    registration = await this.fetch(`/registrations/${task.registrationId}`);
                } catch {}
            }
            
            content.innerHTML = `
                <div class="page-header">
                    <button class="btn btn-secondary" data-navigate="/tasks">← 返回列表</button>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary" data-navigate="/tasks/edit/${id}">编辑</button>
                        ${task.status !== 'completed' ? `
                        <button class="btn btn-primary" onclick="App.completeTask('${id}')">完成任务</button>
                        ` : ''}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>${task.title}</h2>
                            <p>${task.type === 'search' ? '查找任务' : task.type === 'delivery' ? '配送任务' : '任务'}</p>
                        </div>
                        ${this.getTaskStatusBadge(task.status)}
                    </div>
                    <div class="detail-body">
                        <div class="detail-grid">
                            <div class="detail-section">
                                <h3>任务信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">类型</span>
                                        <span class="detail-item-value">${task.type === 'search' ? '查找' : task.type === 'delivery' ? '配送' : task.type || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">负责人</span>
                                        <span class="detail-item-value">${task.assignee || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">截止日期</span>
                                        <span class="detail-item-value">${task.dueDate || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">优先级</span>
                                        <span class="detail-item-value">${this.getPriorityBadge(task.priority)}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>任务描述</h3>
                                <p style="color: var(--color-text); line-height: 1.7;">${task.description || '暂无描述'}</p>
                                ${task.notes ? `<p style="margin-top: 16px; color: var(--color-text-secondary); font-size: 0.9rem;">备注：${task.notes}</p>` : ''}
                            </div>
                        </div>
                    </div>
                </div>

                ${registration ? `
                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>关联登记</h2>
                        </div>
                        <a class="action-link" data-navigate="/registrations/${registration.id}">查看详情 →</a>
                    </div>
                    <div class="detail-body">
                        <div class="detail-grid">
                            <div class="detail-section">
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">旅客</span>
                                        <span class="detail-item-value">${registration.passengerName}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">航班</span>
                                        <span class="detail-item-value">${registration.flightNumber}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">行李牌</span>
                                        <span class="detail-item-value">${registration.baggageTag}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="detail-section">
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">颜色</span>
                                        <span class="detail-item-value">${registration.baggageColor || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">尺寸</span>
                                        <span class="detail-item-value">${registration.baggageSize || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">状态</span>
                                        <span class="detail-item-value">${this.getStatusBadge(registration.status)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                ` : ''}

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>状态变更</h2>
                        </div>
                    </div>
                    <div class="detail-body">
                        <div class="timeline">
                            ${this.getTaskTimeline(task)}
                        </div>
                    </div>
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载任务详情失败', err.message);
        }
    },

    getTaskTimeline(task) {
        const items = [];
        items.push({
            title: '任务创建',
            time: task.createdAt ? new Date(task.createdAt).toLocaleString('zh-CN') : '-',
            done: true
        });
        
        if (task.status === 'in_progress') {
            items.push({
                title: '任务进行中',
                time: task.updatedAt ? new Date(task.updatedAt).toLocaleString('zh-CN') : '-',
                active: true
            });
        }
        
        if (task.status === 'completed') {
            items.push({
                title: '任务已完成',
                time: task.updatedAt ? new Date(task.updatedAt).toLocaleString('zh-CN') : '-',
                done: true
            });
        }
        
        if (task.status !== 'completed') {
            items.push({
                title: '等待完成',
                time: task.dueDate || '待定',
                done: false
            });
        }
        
        return items.map(item => `
            <div class="timeline-item ${item.done ? 'done' : ''} ${item.active ? 'active' : ''}">
                <div class="timeline-dot"></div>
                <div class="timeline-title">${item.title}</div>
                <div class="timeline-time">${item.time}</div>
            </div>
        `).join('');
    },

    async renderTaskForm(editId = null) {
        const app = document.getElementById('app');
        const isEdit = !!editId;
        app.innerHTML = this.getLayout(isEdit ? '编辑任务' : '新建任务');
        
        const content = document.getElementById('page-content');
        let formData = {};
        
        const urlParams = new URLSearchParams(location.hash.split('?')[1] || '');
        const prefillRegId = urlParams.get('reg');
        
        if (isEdit) {
            try {
                formData = await this.fetch(`/tasks/${editId}`);
            } catch (err) {
                content.innerHTML = this.getErrorState('加载数据失败', err.message);
                return;
            }
        }

        content.innerHTML = `
            <div class="page-header">
                <button class="btn btn-secondary" data-navigate="/tasks">← 返回</button>
            </div>

            <div class="form-container">
                <div class="form-header">
                    <h1>${isEdit ? '编辑任务' : '新建任务'}</h1>
                    <p>${isEdit ? '修改任务信息' : '创建新的查找或配送任务'}</p>
                </div>

                <form id="task-form" onsubmit="App.submitTask(event, ${isEdit ? `'${editId}'` : 'null'})">
                    <div class="form-section">
                        <h3 class="form-section-title">基本信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">任务标题</label>
                                <input type="text" class="form-input" name="title" value="${formData.title || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">任务类型</label>
                                <select class="form-input" name="type" required>
                                    <option value="search" ${formData.type === 'search' ? 'selected' : ''}>查找任务</option>
                                    <option value="delivery" ${formData.type === 'delivery' ? 'selected' : ''}>配送任务</option>
                                    <option value="other" ${formData.type === 'other' ? 'selected' : ''}>其他</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">关联登记ID</label>
                                <input type="text" class="form-input" name="registrationId" value="${formData.registrationId || prefillRegId || ''}" placeholder="可选">
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">任务详情</h3>
                        <div class="form-grid">
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label required">任务描述</label>
                                <textarea class="form-input form-textarea" name="description" required>${formData.description || ''}</textarea>
                            </div>
                            <div class="form-group">
                                <label class="form-label">负责人</label>
                                <input type="text" class="form-input" name="assignee" value="${formData.assignee || this.currentUser.name}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">优先级</label>
                                <select class="form-input" name="priority">
                                    <option value="low" ${formData.priority === 'low' ? 'selected' : ''}>低</option>
                                    <option value="medium" ${formData.priority === 'medium' || !formData.priority ? 'selected' : ''}>中</option>
                                    <option value="high" ${formData.priority === 'high' ? 'selected' : ''}>高</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">截止日期</label>
                                <input type="date" class="form-input" name="dueDate" value="${formData.dueDate || ''}">
                            </div>
                            ${isEdit ? `
                            <div class="form-group">
                                <label class="form-label">状态</label>
                                <select class="form-input" name="status">
                                    <option value="pending" ${formData.status === 'pending' ? 'selected' : ''}>待处理</option>
                                    <option value="in_progress" ${formData.status === 'in_progress' ? 'selected' : ''}>进行中</option>
                                    <option value="completed" ${formData.status === 'completed' ? 'selected' : ''}>已完成</option>
                                </select>
                            </div>
                            ` : ''}
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <label class="form-label">备注</label>
                                <textarea class="form-input form-textarea" name="notes">${formData.notes || ''}</textarea>
                            </div>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" data-navigate="/tasks">取消</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? '保存修改' : '创建任务'}</button>
                    </div>
                </form>
            </div>
        `;
    },

    async submitTask(event, editId) {
        event.preventDefault();
        const form = event.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            let result;
            if (editId) {
                result = await this.fetch(`/tasks/${editId}`, { method: 'PUT', body: data });
                this.showToast('任务已更新', 'success');
            } else {
                result = await this.fetch('/tasks', { method: 'POST', body: data });
                this.showToast('任务创建成功', 'success');
            }
            location.hash = `/tasks/${result.id}`;
        } catch (err) {
            this.showToast(err.message || '提交失败', 'error');
        }
    },

    async completeTask(id) {
        try {
            await this.fetch(`/tasks/${id}/status`, { method: 'PUT', body: { status: 'completed' } });
            this.showToast('任务已完成', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async renderMatchesList() {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('候选匹配');
        
        const content = document.getElementById('page-content');
        
        try {
            const matches = await this.fetch('/matches');
            this.data.matches = matches;
            
            content.innerHTML = `
                <div class="page-header">
                    <h1>候选匹配列表</h1>
                </div>
                
                <div class="filters-bar">
                    <select class="select-input" id="match-status-filter" onchange="App.filterMatches()">
                        <option value="">全部状态</option>
                        <option value="pending">待确认</option>
                        <option value="confirmed">已确认</option>
                        <option value="rejected">已拒绝</option>
                    </select>
                </div>
                
                <div class="data-table-container" id="match-table-container">
                    ${matches.length > 0 ? this.getMatchesTable(matches) : this.getEmptyState('暂无匹配记录', '系统正在自动匹配相似行李')}
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载匹配列表失败', err.message);
        }
    },

    async filterMatches() {
        const status = document.getElementById('match-status-filter')?.value || '';
        
        try {
            let matches = await this.fetch('/matches');
            if (status) {
                matches = matches.filter(m => m.status === status);
            }
            const container = document.getElementById('match-table-container');
            container.innerHTML = matches.length > 0 
                ? this.getMatchesTable(matches) 
                : this.getEmptyState('未找到匹配的记录', '尝试调整筛选条件');
        } catch (err) {
            this.showToast('筛选失败', 'error');
        }
    },

    getMatchesTable(matches) {
        return `
            <table class="list-table">
                <thead>
                    <tr>
                        <th>登记信息</th>
                        <th>找到物品</th>
                        <th>匹配度</th>
                        <th>匹配人</th>
                        <th>状态</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${matches.map(m => `
                        <tr>
                            <td>
                                <div style="font-weight: 500;">${m.registrationId}</div>
                            </td>
                            <td>
                                <div style="font-weight: 500;">${m.foundItem?.location || '-'}</div>
                                <div style="font-size: 0.75rem; color: var(--color-text-muted);">${m.foundItem?.tagNumber || '-'}</div>
                            </td>
                            <td>
                                <div class="match-score">
                                    <div class="match-score-bar">
                                        <div class="match-score-fill" style="width: ${m.matchScore}%"></div>
                                    </div>
                                    <span class="match-score-value">${m.matchScore}%</span>
                                </div>
                            </td>
                            <td>${m.matchedBy || '-'}</td>
                            <td>${this.getMatchStatusBadge(m.status)}</td>
                            <td>
                                ${m.status === 'pending' ? `
                                <span class="action-link" onclick="App.confirmMatch('${m.id}')">确认</span> | 
                                <span class="action-link" onclick="App.rejectMatch('${m.id}')">拒绝</span>
                                ` : '<span style="color: var(--color-text-muted);">-</span>'}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    async confirmMatch(id) {
        try {
            const match = await this.fetch(`/matches/${id}`);
            const registrationId = match.registrationId;
            
            const modalHtml = `
                <div class="modal-overlay show" onclick="App.closeModal(event)">
                    <div class="modal" onclick="event.stopPropagation()">
                        <div class="modal-header">
                            <h3>匹配确认 - 选择后续操作</h3>
                            <button class="modal-close" onclick="App.closeModal()">×</button>
                        </div>
                        <div class="modal-body">
                            <p style="margin-bottom: 20px; color: var(--color-text-secondary);">请确认此匹配对应的实际情况：</p>
                            <div style="display: flex; flex-direction: column; gap: 12px;">
                                <button class="btn btn-primary" style="justify-content: center;" 
                                    onclick="App.showPickupFromMatch('${id}', '${registrationId}')">
                                    ✅ 行李已找到，确认领取
                                </button>
                                <button class="btn btn-secondary" style="justify-content: center;" 
                                    onclick="App.closeModal(); location.hash='/claims/new?reg=${registrationId}&match=${id}'">
                                    💰 行李仍未找到，申请赔付
                                </button>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('modal-container').innerHTML = modalHtml;
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },
    
    showPickupFromMatch(matchId, registrationId) {
        this.closeModal();
        this.pendingMatchId = matchId;
        this.currentRegistrationId = registrationId;
        
        const modalHtml = `
            <div class="modal-overlay show" onclick="App.closeModal(event)">
                <div class="modal" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>领取确认</h3>
                        <button class="modal-close" onclick="App.closeModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <p style="margin-bottom: 16px; color: var(--color-text-secondary);">确认行李已找到，旅客可以领取？</p>
                        <div class="form-group">
                            <label class="form-label">领取地点</label>
                            <input type="text" class="form-input" id="pickup-location-match" placeholder="例如：T2航站楼行李服务中心">
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        <button class="btn btn-primary" onclick="App.confirmPickupAndMatch()">确认领取</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('modal-container').innerHTML = modalHtml;
    },
    
    async confirmPickupAndMatch() {
        const matchId = this.pendingMatchId;
        const registrationId = this.currentRegistrationId;
        const location = document.getElementById('pickup-location-match').value || '行李服务中心';
        
        if (!matchId || !registrationId) {
            this.showToast('参数错误', 'error');
            return;
        }
        
        try {
            await this.fetch(`/matches/${matchId}/status`, { 
                method: 'PUT', 
                body: { status: 'confirmed' } 
            });
            
            await this.fetch(`/registrations/${registrationId}/status`, { 
                method: 'PUT', 
                body: { status: 'found' } 
            });
            
            await this.fetch('/notifications', { 
                method: 'POST', 
                body: {
                    registrationId,
                    type: 'pickup_ready',
                    message: `您的行李已找到，请携带有效证件前往${location}领取。`
                }
            });
            
            this.closeModal();
            this.pendingMatchId = null;
            this.currentRegistrationId = null;
            this.showToast('领取已确认，通知已发送', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async rejectMatch(id) {
        try {
            await this.fetch(`/matches/${id}/status`, { method: 'PUT', body: { status: 'rejected' } });
            this.showToast('匹配已拒绝', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async renderClaimsList() {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('赔付管理');
        
        const content = document.getElementById('page-content');
        
        try {
            const claims = await this.fetch('/claims');
            this.data.claims = claims;
            
            content.innerHTML = `
                <div class="page-header">
                    <h1>赔付管理列表</h1>
                    <button class="btn btn-primary" data-navigate="/claims/new">+ 新建赔付</button>
                </div>
                
                <div class="filters-bar">
                    <select class="select-input" id="claim-status-filter" onchange="App.filterClaims()">
                        <option value="">全部状态</option>
                        <option value="pending">待审批</option>
                        <option value="approved">已批准</option>
                        <option value="rejected">已拒绝</option>
                        <option value="paid">已支付</option>
                    </select>
                </div>
                
                <div class="data-table-container" id="claim-table-container">
                    ${claims.length > 0 ? this.getClaimsTable(claims) : this.getEmptyState('暂无赔付记录', '点击右上角"新建赔付"开始')}
                </div>
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载赔付列表失败', err.message);
        }
    },

    async filterClaims() {
        const status = document.getElementById('claim-status-filter')?.value || '';
        
        try {
            let claims = await this.fetch('/claims');
            if (status) {
                claims = claims.filter(c => c.status === status);
            }
            const container = document.getElementById('claim-table-container');
            container.innerHTML = claims.length > 0 
                ? this.getClaimsTable(claims) 
                : this.getEmptyState('未找到匹配的赔付记录', '尝试调整筛选条件');
        } catch (err) {
            this.showToast('筛选失败', 'error');
        }
    },

    getClaimsTable(claims) {
        return `
            <table class="list-table">
                <thead>
                    <tr>
                        <th>申请人</th>
                        <th>关联登记</th>
                        <th>赔付金额</th>
                        <th>支付方式</th>
                        <th>状态</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${claims.map(c => `
                        <tr>
                            <td>
                                <div style="font-weight: 500;">${c.claimantName}</div>
                            </td>
                            <td>${c.registrationId || '-'}</td>
                            <td style="font-weight: 600;">¥${(c.amount || 0).toLocaleString()}</td>
                            <td>${c.paymentMethod || '-'}</td>
                            <td>${this.getClaimStatusBadge(c.status)}</td>
                            <td>
                                <span class="action-link" data-navigate="/claims/${c.id}">查看</span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    async renderClaimDetail(id) {
        const app = document.getElementById('app');
        app.innerHTML = this.getLayout('赔付详情');
        
        const content = document.getElementById('page-content');
        
        try {
            const claim = await this.fetch(`/claims/${id}`);
            
            let registration = null;
            if (claim.registrationId) {
                try {
                    registration = await this.fetch(`/registrations/${claim.registrationId}`);
                } catch {}
            }
            
            content.innerHTML = `
                <div class="page-header">
                    <button class="btn btn-secondary" data-navigate="/claims">← 返回列表</button>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-secondary" data-navigate="/claims/edit/${id}">编辑</button>
                        ${claim.status === 'pending' ? `
                        <button class="btn btn-danger btn-sm" onclick="App.rejectClaim('${id}')">拒绝</button>
                        <button class="btn btn-primary" onclick="App.approveClaim('${id}')">批准</button>
                        ` : ''}
                    </div>
                </div>

                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>${claim.claimantName} - 赔付申请</h2>
                            <p>申请金额：¥${(claim.amount || 0).toLocaleString()}</p>
                        </div>
                        ${this.getClaimStatusBadge(claim.status)}
                    </div>
                    <div class="detail-body">
                        <div class="detail-grid">
                            <div class="detail-section">
                                <h3>赔付信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">申请人</span>
                                        <span class="detail-item-value">${claim.claimantName}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">赔付金额</span>
                                        <span class="detail-item-value" style="color: var(--color-accent); font-weight: 600;">¥${(claim.amount || 0).toLocaleString()}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">支付方式</span>
                                        <span class="detail-item-value">${claim.paymentMethod || '-'}</span>
                                    </div>
                                    ${claim.bankName ? `
                                    <div class="detail-item">
                                        <span class="detail-item-label">银行</span>
                                        <span class="detail-item-value">${claim.bankName}</span>
                                    </div>
                                    ` : ''}
                                    ${claim.accountNumber ? `
                                    <div class="detail-item">
                                        <span class="detail-item-label">账号</span>
                                        <span class="detail-item-value">${claim.accountNumber}</span>
                                    </div>
                                    ` : ''}
                                </div>
                            </div>
                            
                            <div class="detail-section">
                                <h3>审批信息</h3>
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">审批人</span>
                                        <span class="detail-item-value">${claim.approvedBy || '-'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">审批日期</span>
                                        <span class="detail-item-value">${claim.approvedDate || '-'}</span>
                                    </div>
                                </div>
                                ${claim.notes ? `
                                <div style="margin-top: 16px;">
                                    <h3 style="font-size: 0.85rem; color: var(--color-text-secondary); margin-bottom: 8px;">备注</h3>
                                    <p style="color: var(--color-text); line-height: 1.7;">${claim.notes}</p>
                                </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>

                ${registration ? `
                <div class="detail-card">
                    <div class="detail-header">
                        <div class="detail-header-left">
                            <h2>关联登记</h2>
                        </div>
                        <a class="action-link" data-navigate="/registrations/${registration.id}">查看详情 →</a>
                    </div>
                    <div class="detail-body">
                        <div class="detail-grid">
                            <div class="detail-section">
                                <div class="detail-list">
                                    <div class="detail-item">
                                        <span class="detail-item-label">旅客</span>
                                        <span class="detail-item-value">${registration.passengerName}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">航班</span>
                                        <span class="detail-item-value">${registration.flightNumber}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">行李牌</span>
                                        <span class="detail-item-value">${registration.baggageTag}</span>
                                    </div>
                                    <div class="detail-item">
                                        <span class="detail-item-label">预估价值</span>
                                        <span class="detail-item-value">¥${(registration.estimatedValue || 0).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                ` : ''}
            `;
        } catch (err) {
            content.innerHTML = this.getErrorState('加载赔付详情失败', err.message);
        }
    },

    async renderClaimForm(editId = null) {
        const app = document.getElementById('app');
        const isEdit = !!editId;
        app.innerHTML = this.getLayout(isEdit ? '编辑赔付' : '新建赔付');
        
        const content = document.getElementById('page-content');
        let formData = {};
        
        const urlParams = new URLSearchParams(location.hash.split('?')[1] || '');
        const prefillRegId = urlParams.get('reg');
        const prefillMatchId = urlParams.get('match');
        let prefillRegistration = null;
        
        if (prefillRegId) {
            try {
                prefillRegistration = await this.fetch(`/registrations/${prefillRegId}`);
            } catch {}
        }
        
        if (isEdit) {
            try {
                formData = await this.fetch(`/claims/${editId}`);
            } catch (err) {
                content.innerHTML = this.getErrorState('加载数据失败', err.message);
                return;
            }
        }

        const fromMatchHint = prefillMatchId ? `
            <div style="margin-bottom: 16px; padding: 12px 16px; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; font-size: 0.85rem; color: #92400e;">
                💡 此赔付申请来自候选匹配确认流程，提交后将自动更新相关状态。
            </div>
        ` : '';

        content.innerHTML = `
            <div class="page-header">
                <button class="btn btn-secondary" data-navigate="/claims">← 返回</button>
            </div>

            <div class="form-container">
                <div class="form-header">
                    <h1>${isEdit ? '编辑赔付申请' : '新建赔付申请'}</h1>
                    <p>${isEdit ? '修改赔付申请信息' : '为旅客创建新的赔付申请'}</p>
                </div>

                ${fromMatchHint}

                <form id="claim-form" onsubmit="App.submitClaim(event, ${isEdit ? `'${editId}'` : 'null'}, ${prefillMatchId ? `'${prefillMatchId}'` : 'null'})">
                    <div class="form-section">
                        <h3 class="form-section-title">基本信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">申请人姓名</label>
                                <input type="text" class="form-input" name="claimantName" value="${formData.claimantName || prefillRegistration?.passengerName || ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">关联登记ID</label>
                                <input type="text" class="form-input" name="registrationId" value="${formData.registrationId || prefillRegId || ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">赔付金额（元）</label>
                                <input type="number" class="form-input" name="amount" value="${formData.amount || prefillRegistration?.estimatedValue || ''}" min="0" required>
                            </div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">支付信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label required">支付方式</label>
                                <select class="form-input" name="paymentMethod" required>
                                    <option value="银行转账" ${formData.paymentMethod === '银行转账' ? 'selected' : ''}>银行转账</option>
                                    <option value="现金" ${formData.paymentMethod === '现金' ? 'selected' : ''}>现金</option>
                                    <option value="支票" ${formData.paymentMethod === '支票' ? 'selected' : ''}>支票</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">银行名称</label>
                                <input type="text" class="form-input" name="bankName" value="${formData.bankName || ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">银行账号</label>
                                <input type="text" class="form-input" name="accountNumber" value="${formData.accountNumber || ''}">
                            </div>
                        </div>
                    </div>

                    ${isEdit ? `
                    <div class="form-section">
                        <h3 class="form-section-title">审批信息</h3>
                        <div class="form-grid">
                            <div class="form-group">
                                <label class="form-label">状态</label>
                                <select class="form-input" name="status">
                                    <option value="pending" ${formData.status === 'pending' ? 'selected' : ''}>待审批</option>
                                    <option value="approved" ${formData.status === 'approved' ? 'selected' : ''}>已批准</option>
                                    <option value="rejected" ${formData.status === 'rejected' ? 'selected' : ''}>已拒绝</option>
                                    <option value="paid" ${formData.status === 'paid' ? 'selected' : ''}>已支付</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">审批人</label>
                                <input type="text" class="form-input" name="approvedBy" value="${formData.approvedBy || ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">审批日期</label>
                                <input type="date" class="form-input" name="approvedDate" value="${formData.approvedDate || ''}">
                            </div>
                        </div>
                    </div>
                    ` : ''}

                    <div class="form-section">
                        <h3 class="form-section-title">备注</h3>
                        <div class="form-grid">
                            <div class="form-group" style="grid-column: 1 / -1;">
                                <textarea class="form-input form-textarea" name="notes" placeholder="说明赔付原因...">${formData.notes || ''}</textarea>
                            </div>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" data-navigate="/claims">取消</button>
                        <button type="submit" class="btn btn-primary">${isEdit ? '保存修改' : '提交申请'}</button>
                    </div>
                </form>
            </div>
        `;
    },

    async submitClaim(event, editId, matchId = null) {
        event.preventDefault();
        const form = event.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        data.amount = data.amount ? parseInt(data.amount) : 0;
        const registrationId = data.registrationId;

        try {
            let result;
            if (editId) {
                result = await this.fetch(`/claims/${editId}`, { method: 'PUT', body: data });
                this.showToast('赔付申请已更新', 'success');
            } else {
                result = await this.fetch('/claims', { method: 'POST', body: data });
                
                if (matchId) {
                    await this.fetch(`/matches/${matchId}/status`, { 
                        method: 'PUT', 
                        body: { status: 'rejected' } 
                    });
                }
                
                if (registrationId) {
                    await this.fetch(`/registrations/${registrationId}/status`, { 
                        method: 'PUT', 
                        body: { status: 'claiming' } 
                    });
                    
                    try {
                        const registration = await this.fetch(`/registrations/${registrationId}`);
                        await this.fetch('/notifications', { 
                            method: 'POST', 
                            body: {
                                registrationId,
                                recipient: registration.passengerName,
                                type: 'claim_submitted',
                                message: `您好${registration.passengerName}，您的赔付申请已提交，我们将尽快处理，请保持电话畅通。`
                            }
                        });
                    } catch {}
                }
                
                this.showToast('赔付申请创建成功，登记已进入赔付流程', 'success');
            }
            location.hash = `/claims/${result.id}`;
        } catch (err) {
            this.showToast(err.message || '提交失败', 'error');
        }
    },

    async approveClaim(id) {
        try {
            await this.fetch(`/claims/${id}`, { 
                method: 'PUT', 
                body: { 
                    status: 'approved',
                    approvedBy: this.currentUser.name,
                    approvedDate: new Date().toISOString().split('T')[0]
                } 
            });
            this.showToast('赔付已批准', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async rejectClaim(id) {
        try {
            await this.fetch(`/claims/${id}`, { method: 'PUT', body: { status: 'rejected' } });
            this.showToast('赔付已拒绝', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    showStatusModal(registrationId, currentStatus) {
        const statuses = [
            { value: 'pending', label: '待处理' },
            { value: 'searching', label: '查找中' },
            { value: 'matching', label: '匹配中' },
            { value: 'found', label: '已找到' },
            { value: 'claiming', label: '赔付中' },
            { value: 'closed', label: '已关闭' }
        ];

        const modalHtml = `
            <div class="modal-overlay show" onclick="App.closeModal(event)">
                <div class="modal" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>变更状态</h3>
                        <button class="modal-close" onclick="App.closeModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <p style="margin-bottom: 16px; color: var(--color-text-secondary);">当前状态：${this.getStatusBadge(currentStatus)}</p>
                        <div class="form-group">
                            <label class="form-label">选择新状态</label>
                            <select class="form-input" id="status-select">
                                ${statuses.map(s => `
                                    <option value="${s.value}" ${s.value === currentStatus ? 'selected' : ''}>${s.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        <button class="btn btn-primary" onclick="App.changeStatus('${registrationId}')">确认</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modal-container').innerHTML = modalHtml;
    },

    closeModal(event) {
        if (event && event.target !== event.currentTarget) return;
        document.getElementById('modal-container').innerHTML = '';
    },

    async changeStatus(registrationId) {
        const newStatus = document.getElementById('status-select').value;
        try {
            await this.fetch(`/registrations/${registrationId}/status`, { method: 'PUT', body: { status: newStatus } });
            this.showToast('状态已更新', 'success');
            this.closeModal();
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    showPickupModal(registrationId, passengerName, passengerPhone) {
        const modalHtml = `
            <div class="modal-overlay show" onclick="App.closeModal(event)">
                <div class="modal" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>领取确认</h3>
                        <button class="modal-close" onclick="App.closeModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <p style="margin-bottom: 16px; color: var(--color-text-secondary);">确认行李已找到，旅客可以领取？</p>
                        <div style="padding: 16px; background: var(--color-bg-alt); border-radius: var(--radius-md); margin-bottom: 16px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                                <span style="color: var(--color-text-secondary);">旅客</span>
                                <span style="font-weight: 500;">${passengerName}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span style="color: var(--color-text-secondary);">电话</span>
                                <span style="font-weight: 500;">${passengerPhone}</span>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label">领取地点</label>
                            <input type="text" class="form-input" id="pickup-location" placeholder="例如：T2航站楼行李服务中心">
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        <button class="btn btn-primary" onclick="App.confirmPickup('${registrationId}', '${passengerName}')">确认领取</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('modal-container').innerHTML = modalHtml;
    },

    async confirmPickup(registrationId, passengerName) {
        const location = document.getElementById('pickup-location').value || '行李服务中心';
        try {
            await this.fetch(`/registrations/${registrationId}/status`, { 
                method: 'PUT', 
                body: { status: 'found' } 
            });
            
            await this.fetch('/notifications', { 
                method: 'POST', 
                body: {
                    registrationId,
                    recipient: passengerName,
                    type: 'pickup_ready',
                    message: `您好${passengerName}，您的行李已找到，请携带有效证件前往${location}领取。`
                }
            });
            
            this.closeModal();
            this.showToast('领取已确认，通知已发送', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async closeRegistration(registrationId) {
        const modalHtml = `
            <div class="modal-overlay show" onclick="App.closeModal(event)">
                <div class="modal" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>关闭登记</h3>
                        <button class="modal-close" onclick="App.closeModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <p style="color: var(--color-text-secondary);">确认关闭此登记？关闭后将无法再进行操作。</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        <button class="btn btn-danger" onclick="App.confirmCloseRegistration('${registrationId}')">确认关闭</button>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('modal-container').innerHTML = modalHtml;
    },

    async confirmCloseRegistration(registrationId) {
        try {
            await this.fetch(`/registrations/${registrationId}/status`, { 
                method: 'PUT', 
                body: { status: 'closed' } 
            });
            this.closeModal();
            this.showToast('登记已关闭', 'success');
            this.router();
        } catch (err) {
            this.showToast('操作失败', 'error');
        }
    },

    async sendNotification(registrationId, passengerName, passengerPhone) {
        const messages = [
            `您好${passengerName}，您的行李正在查找中，请耐心等待，有消息我们会第一时间通知您。`,
            `您好${passengerName}，您的行李已有初步线索，我们正在核实，请保持电话畅通。`,
            `您好${passengerName}，感谢您的配合，我们正在全力查找您的行李。`
        ];
        const message = messages[Math.floor(Math.random() * messages.length)];

        const modalHtml = `
            <div class="modal-overlay show" onclick="App.closeModal(event)">
                <div class="modal" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>发送通知</h3>
                        <button class="modal-close" onclick="App.closeModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label class="form-label">接收人</label>
                            <input type="text" class="form-input" id="notif-recipient" value="${passengerName}" readonly>
                        </div>
                        <div class="form-group" style="margin-top: 12px;">
                            <label class="form-label">手机号码</label>
                            <input type="tel" class="form-input" id="notif-phone" value="${passengerPhone}">
                        </div>
                        <div class="form-group" style="margin-top: 12px;">
                            <label class="form-label">通知内容</label>
                            <textarea class="form-input form-textarea" id="notif-message">${message}</textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="App.closeModal()">取消</button>
                        <button class="btn btn-primary" onclick="App.confirmSendNotification('${registrationId}')">发送</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modal-container').innerHTML = modalHtml;
    },

    async confirmSendNotification(registrationId) {
        const recipient = document.getElementById('notif-recipient').value;
        const phone = document.getElementById('notif-phone').value;
        const message = document.getElementById('notif-message').value;

        try {
            await this.fetch('/notifications', { 
                method: 'POST', 
                body: {
                    registrationId,
                    recipient,
                    recipientPhone: phone,
                    message,
                    type: 'sms'
                }
            });
            this.showToast('通知已发送', 'success');
            this.closeModal();
        } catch (err) {
            this.showToast('发送失败', 'error');
        }
    },

    getStatusBadge(status) {
        const labels = {
            pending: '待处理',
            searching: '查找中',
            matching: '匹配中',
            found: '已找到',
            claiming: '赔付中',
            closed: '已关闭'
        };
        return `<span class="status-badge status-${status}">${labels[status] || status}</span>`;
    },

    getTaskStatusBadge(status) {
        const labels = {
            pending: '待处理',
            in_progress: '进行中',
            completed: '已完成'
        };
        const classes = {
            pending: 'status-pending',
            in_progress: 'status-matching',
            completed: 'status-found'
        };
        return `<span class="status-badge ${classes[status] || 'status-pending'}">${labels[status] || status}</span>`;
    },

    getMatchStatusBadge(status) {
        const labels = {
            pending: '待确认',
            confirmed: '已确认',
            rejected: '已拒绝'
        };
        const classes = {
            pending: 'status-pending',
            confirmed: 'status-found',
            rejected: 'status-closed'
        };
        return `<span class="status-badge ${classes[status] || 'status-pending'}">${labels[status] || status}</span>`;
    },

    getClaimStatusBadge(status) {
        const labels = {
            pending: '待审批',
            approved: '已批准',
            rejected: '已拒绝',
            paid: '已支付'
        };
        const classes = {
            pending: 'status-pending',
            approved: 'status-found',
            rejected: 'status-closed',
            paid: 'status-claiming'
        };
        return `<span class="status-badge ${classes[status] || 'status-pending'}">${labels[status] || status}</span>`;
    },

    getPriorityBadge(priority) {
        const labels = { low: '低', medium: '中', high: '高' };
        const colors = {
            low: 'background: #f1f5f9; color: #475569;',
            medium: 'background: #fef3c7; color: #92400e;',
            high: 'background: #fee2e2; color: #991b1b;'
        };
        return `<span style="padding: 2px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 500; ${colors[priority] || colors.medium}">${labels[priority] || priority}</span>`;
    },

    getEmptyState(title, subtitle) {
        return `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <h3>${title}</h3>
                <p>${subtitle}</p>
            </div>
        `;
    },

    getErrorState(title, message) {
        return `
            <div class="error-state">
                <div class="error-state-icon">⚠️</div>
                <h3>${title}</h3>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">重试</button>
            </div>
        `;
    },

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<strong>${type === 'success' ? '✓ 成功' : type === 'error' ? '✕ 错误' : '⚠ 提示'}：</strong>${message}`;
        container.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
