const Residents = {
    currentFilter: { search: '', status: '' },
    
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const residents = await apiService.getAll('residents');
            this.renderList(container, residents);
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    renderList(container, residents) {
        const filteredResidents = residents.filter(r => {
            const matchSearch = !this.currentFilter.search || 
                r.name.includes(this.currentFilter.search) ||
                r.roomNumber.includes(this.currentFilter.search);
            const matchStatus = !this.currentFilter.status || r.status === this.currentFilter.status;
            return matchSearch && matchStatus;
        });

        container.innerHTML = `
            <div class="page-header">
                <div class="page-header-left">
                    <h1>老人档案</h1>
                    <p>管理所有入住老人的基本信息</p>
                </div>
                <div class="page-header-actions">
                    <button class="btn btn-primary" id="addResidentBtn">
                        ${CommonComponents.getIcon('plus')} 新增老人
                    </button>
                </div>
            </div>
            
            <div class="filter-bar">
                <div class="filter-item">
                    <span class="filter-label">搜索</span>
                    <input type="text" class="search-input" id="residentSearch" placeholder="搜索姓名、房间号..." value="${this.currentFilter.search || ''}">
                </div>
                <div class="filter-item">
                    <span class="filter-label">状态</span>
                    <select class="select" id="residentStatusFilter">
                        <option value="">全部状态</option>
                        ${ENUMS.RESIDENT_STATUS.map(s => `
                            <option value="${s.value}" ${this.currentFilter.status === s.value ? 'selected' : ''}>${s.label}</option>
                        `).join('')}
                    </select>
                </div>
                <div class="filter-item" style="margin-left: auto;">
                    <span class="filter-label">共 ${filteredResidents.length} 位老人</span>
                </div>
            </div>
            
            <div class="card" style="padding: 0;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>老人</th>
                            <th>年龄</th>
                            <th>房间</th>
                            <th>入住日期</th>
                            <th>慢性病</th>
                            <th>状态</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredResidents.length === 0 ? `
                            <tr>
                                <td colspan="7" style="padding: var(--space-10); text-align: center; color: var(--color-text-muted);">
                                    暂无老人档案
                                </td>
                            </tr>
                        ` : filteredResidents.map(r => `
                            <tr data-id="${r.id}">
                                <td>
                                    <div style="display: flex; align-items: center; gap: var(--space-3);">
                                        <div class="profile-avatar" style="width: 40px; height: 40px; font-size: 1rem; border-radius: var(--radius-md);">
                                            ${r.avatar || r.name[0]}
                                        </div>
                                        <div>
                                            <div style="font-weight: 600;">${r.name}</div>
                                            <div style="font-size: 0.8rem; color: var(--color-text-muted);">
                                                ${getEnumLabel('GENDER', r.gender)} · ${r.idCard?.slice(-4) || ''}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>${r.age}岁</td>
                                <td>${r.roomNumber}-${r.bedNumber}</td>
                                <td>${formatDate(r.admissionDate)}</td>
                                <td>
                                    <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                                        ${(r.chronicDiseases || []).slice(0, 2).map(d => `<span class="tag">${d}</span>`).join('')}
                                        ${(r.chronicDiseases || []).length > 2 ? `<span class="tag">+${r.chronicDiseases.length - 2}</span>` : ''}
                                    </div>
                                </td>
                                <td>${CommonComponents.formatBadge(r.status, 'RESIDENT_STATUS')}</td>
                                <td>
                                    <div class="table-actions">
                                        <button class="action-btn" data-action="view" title="查看">
                                            ${CommonComponents.getIcon('eye')}
                                        </button>
                                        <button class="action-btn" data-action="edit" title="编辑">
                                            ${CommonComponents.getIcon('edit')}
                                        </button>
                                        <button class="action-btn danger" data-action="delete" title="删除">
                                            ${CommonComponents.getIcon('trash')}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        this.bindEvents();
    },

    bindEvents() {
        document.getElementById('addResidentBtn')?.addEventListener('click', () => this.openForm());
        
        document.getElementById('residentSearch')?.addEventListener('input', CommonComponents.debounce((e) => {
            this.currentFilter.search = e.target.value;
            this.refresh();
        }, 300));
        
        document.getElementById('residentStatusFilter')?.addEventListener('change', (e) => {
            this.currentFilter.status = e.target.value;
            this.refresh();
        });

        document.querySelectorAll('.data-table tbody tr').forEach(row => {
            const id = row.dataset.id;
            row.querySelectorAll('.action-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    if (action === 'view') this.viewDetail(id);
                    else if (action === 'edit') this.openForm(id);
                    else if (action === 'delete') this.delete(id);
                });
            });
            
            row.addEventListener('click', () => this.viewDetail(id));
        });
    },

    async refresh() {
        const container = document.getElementById('contentArea');
        const residents = await apiService.getAll('residents');
        this.renderList(container, residents);
    },

    async viewDetail(id) {
        stateService.set('selectedResident', id);
        App.navigateTo('residentDetail');
    },

    async renderDetail(container) {
        const id = stateService.get('selectedResident');
        if (!id) {
            App.navigateTo('residents');
            return;
        }

        CommonComponents.showLoading(container);

        try {
            const [resident, assessments, carePlans, tasks, incidents, communications] = await Promise.all([
                apiService.getById('residents', id),
                apiService.getByResident('riskAssessments', id),
                apiService.getByResident('carePlans', id),
                apiService.getByResident('dailyTasks', id),
                apiService.getByResident('incidents', id),
                apiService.getByResident('familyCommunications', id)
            ]);

            if (!resident) {
                CommonComponents.showErrorState(container, '未找到', '该老人档案不存在', () => App.navigateTo('residents'));
                return;
            }

            const activeCarePlan = carePlans.find(p => p.status === 'active');
            const latestAssessment = assessments[0];

            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>
                            <button class="btn btn-ghost" id="backToList" style="margin-right: var(--space-3);">
                                ← 返回
                            </button>
                            老人详情
                        </h1>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-secondary" id="editResidentBtn">
                            ${CommonComponents.getIcon('edit')} 编辑
                        </button>
                    </div>
                </div>

                <div class="profile-header">
                    <div class="profile-avatar">${resident.avatar || resident.name[0]}</div>
                    <div class="profile-info">
                        <div class="profile-name">
                            ${resident.name}
                            ${CommonComponents.formatBadge(resident.status, 'RESIDENT_STATUS')}
                        </div>
                        <div class="profile-meta">
                            <span class="meta-item">${CommonComponents.getIcon('user')} ${getEnumLabel('GENDER', resident.gender)} · ${resident.age}岁</span>
                            <span class="meta-item">${CommonComponents.getIcon('calendar')} 出生日期：${formatDate(resident.birthDate)}</span>
                            <span class="meta-item">${CommonComponents.getIcon('clock')} 入住日期：${formatDate(resident.admissionDate)}</span>
                        </div>
                        <div class="profile-meta">
                            <span class="meta-item">房间：${resident.roomNumber}-${resident.bedNumber}</span>
                            <span class="meta-item">血型：${getEnumLabel('BLOOD_TYPE', resident.bloodType)}</span>
                            <span class="meta-item">婚姻：${getEnumLabel('MARITAL_STATUS', resident.maritalStatus)}</span>
                        </div>
                        <div class="profile-actions">
                            <button class="btn btn-secondary btn-sm" id="newTaskBtn">新增任务</button>
                            <button class="btn btn-secondary btn-sm" id="newIncidentBtn">记录事件</button>
                            <button class="btn btn-secondary btn-sm" id="newCommunicationBtn">家属沟通</button>
                        </div>
                    </div>
                </div>

                <div class="tabs" id="detailTabs">
                    <button class="tab active" data-tab="basic">基本信息</button>
                    <button class="tab" data-tab="health">健康信息</button>
                    <button class="tab" data-tab="care">照护计划</button>
                    <button class="tab" data-tab="tasks">护理任务</button>
                    <button class="tab" data-tab="incidents">异常事件</button>
                    <button class="tab" data-tab="family">家属沟通</button>
                </div>

                <div id="tabContent">
                    <div class="tab-content active" data-tab="basic">
                        ${this.renderBasicTab(resident)}
                    </div>
                    <div class="tab-content" data-tab="health">
                        ${this.renderHealthTab(resident, latestAssessment)}
                    </div>
                    <div class="tab-content" data-tab="care">
                        ${this.renderCareTab(activeCarePlan)}
                    </div>
                    <div class="tab-content" data-tab="tasks">
                        ${this.renderTasksTab(tasks)}
                    </div>
                    <div class="tab-content" data-tab="incidents">
                        ${this.renderIncidentsTab(incidents)}
                    </div>
                    <div class="tab-content" data-tab="family">
                        ${this.renderFamilyTab(resident, communications)}
                    </div>
                </div>
            `;

            this.bindDetailEvents();
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.renderDetail(container));
        }
    },

    renderBasicTab(resident) {
        return `
            <div class="detail-page">
                <div class="detail-main">
                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">基本信息</div>
                        </div>
                        <div class="card-body">
                            <div class="info-grid">
                                <div class="info-item">
                                    <div class="info-label">姓名</div>
                                    <div class="info-value">${resident.name}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">性别</div>
                                    <div class="info-value">${getEnumLabel('GENDER', resident.gender)}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">出生日期</div>
                                    <div class="info-value">${formatDate(resident.birthDate)}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">年龄</div>
                                    <div class="info-value">${resident.age}岁</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">身份证号</div>
                                    <div class="info-value">${resident.idCard}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">血型</div>
                                    <div class="info-value">${getEnumLabel('BLOOD_TYPE', resident.bloodType)}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">婚姻状况</div>
                                    <div class="info-value">${getEnumLabel('MARITAL_STATUS', resident.maritalStatus)}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">宗教信仰</div>
                                    <div class="info-value">${resident.religion || '-'}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">文化程度</div>
                                    <div class="info-value">${resident.education || '-'}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">原职业</div>
                                    <div class="info-value">${resident.occupation || '-'}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">籍贯</div>
                                    <div class="info-value">${resident.nativePlace || '-'}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">入住日期</div>
                                    <div class="info-value">${formatDate(resident.admissionDate)}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">房间信息</div>
                        </div>
                        <div class="card-body">
                            <div class="info-grid">
                                <div class="info-item">
                                    <div class="info-label">房间号</div>
                                    <div class="info-value">${resident.roomNumber}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">床位号</div>
                                    <div class="info-value">${resident.bedNumber}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    ${resident.notes ? `
                        <div class="card">
                            <div class="card-header">
                                <div class="section-title">备注</div>
                            </div>
                            <div class="card-body">
                                <p style="color: var(--color-text);">${resident.notes}</p>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <div class="detail-sidebar">
                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">紧急联系人</div>
                        </div>
                        <div class="card-body">
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">姓名</div>
                                <div class="info-value">${resident.emergencyContact?.name || '-'}</div>
                            </div>
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">关系</div>
                                <div class="info-value">${resident.emergencyContact?.relation || '-'}</div>
                            </div>
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">电话</div>
                                <div class="info-value">${resident.emergencyContact?.phone || '-'}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">地址</div>
                                <div class="info-value">${resident.emergencyContact?.address || '-'}</div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">主要家属</div>
                        </div>
                        <div class="card-body">
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">姓名</div>
                                <div class="info-value">${resident.primaryFamily?.name || '-'}</div>
                            </div>
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">关系</div>
                                <div class="info-value">${resident.primaryFamily?.relation || '-'}</div>
                            </div>
                            <div class="info-item" style="margin-bottom: var(--space-3);">
                                <div class="info-label">电话</div>
                                <div class="info-value">${resident.primaryFamily?.phone || '-'}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">微信</div>
                                <div class="info-value">${resident.primaryFamily?.wechat || '-'}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    renderHealthTab(resident, assessment) {
        return `
            <div class="detail-page">
                <div class="detail-main">
                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">过敏史</div>
                        </div>
                        <div class="card-body">
                            ${(resident.allergies && resident.allergies.length > 0) ? `
                                <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                                    ${resident.allergies.map(a => `<span class="badge badge-error">${a}</span>`).join('')}
                                </div>
                            ` : '<span style="color: var(--color-text-muted);">无</span>'}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header">
                            <div class="section-title">慢性疾病</div>
                        </div>
                        <div class="card-body">
                            ${(resident.chronicDiseases && resident.chronicDiseases.length > 0) ? `
                                <div style="display: flex; flex-wrap: gap: var(--space-2);">
                                    ${resident.chronicDiseases.map(d => `<span class="badge badge-warning">${d}</span>`).join('')}
                                </div>
                            ` : '<span style="color: var(--color-text-muted);">无</span>'}
                        </div>
                    </div>

                    ${assessment ? `
                        <div class="card">
                            <div class="card-header">
                                <div class="section-title">最新风险评估</div>
                                <span style="font-size: 0.85rem; color: var(--color-text-muted);">
                                    ${formatDate(assessment.assessmentDate)}
                                </span>
                            </div>
                            <div class="card-body">
                                <div class="risk-score ${assessment.overallRisk.level}">
                                    <div class="risk-score-value">${assessment.overallRisk.level === 'high' ? '高' : assessment.overallRisk.level === 'medium' ? '中' : '低'}</div>
                                    <div class="risk-score-info">
                                        <div class="risk-score-level">综合风险等级</div>
                                        <div class="risk-score-desc">${assessment.overallRisk.summary}</div>
                                    </div>
                                </div>
                                
                                <div class="divider"></div>
                                
                                <div class="info-grid">
                                    <div class="info-item">
                                        <div class="info-label">跌倒风险</div>
                                        <div class="info-value">${CommonComponents.formatBadge(assessment.fallRisk.level, 'RISK_LEVEL')}</div>
                                    </div>
                                    <div class="info-item">
                                        <div class="info-label">压疮风险</div>
                                        <div class="info-value">${CommonComponents.formatBadge(assessment.pressureSoreRisk.level, 'RISK_LEVEL')}</div>
                                    </div>
                                    <div class="info-item">
                                        <div class="info-label">噎食风险</div>
                                        <div class="info-value">${CommonComponents.formatBadge(assessment.chokingRisk.level, 'RISK_LEVEL')}</div>
                                    </div>
                                    <div class="info-item">
                                        <div class="info-label">认知障碍</div>
                                        <div class="info-value">${CommonComponents.formatBadge(assessment.cognitiveImpairment.level, 'RISK_LEVEL')}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ` : `
                        <div class="card">
                            <div class="card-body">
                                <div class="empty-state" style="padding: var(--space-6);">
                                    <div class="empty-title">暂无风险评估</div>
                                    <div class="empty-description">建议为老人进行风险评估以制定合适的照护计划</div>
                                </div>
                            </div>
                        </div>
                    `}
                </div>
            </div>
        `;
    },

    renderCareTab(carePlan) {
        if (!carePlan) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state" style="padding: var(--space-8);">
                            <div class="empty-title">暂无照护计划</div>
                            <div class="empty-description">为老人制定个性化照护计划，确保照护质量</div>
                            <button class="btn btn-primary" id="createCarePlanBtn">创建照护计划</button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <div class="section-title">当前照护计划</div>
                        <span style="font-size: 0.85rem; color: var(--color-text-muted);">
                            版本 ${carePlan.version} · 生效日期 ${formatDate(carePlan.effectiveDate)}
                        </span>
                    </div>
                    ${CommonComponents.formatBadge(carePlan.status, 'CARE_PLAN_STATUS')}
                </div>
                <div class="card-body">
                    <div class="alert alert-info">
                        ${CommonComponents.getIcon('heart')}
                        <div class="alert-content">
                            <div class="alert-title">照护等级：${getEnumLabel('NURSING_LEVEL', carePlan.nursingLevel)}</div>
                        </div>
                    </div>

                    <div class="divider"></div>
                    
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">日常照护</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <div class="info-label">个人卫生</div>
                            <div class="info-value">${carePlan.dailyCare?.personalHygiene?.frequency || '-'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">口腔护理</div>
                            <div class="info-value">${carePlan.dailyCare?.oralCare?.frequency || '-'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">洗浴</div>
                            <div class="info-value">${carePlan.dailyCare?.bathing?.frequency || '-'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">穿衣协助</div>
                            <div class="info-value">${carePlan.dailyCare?.dressing?.assistance || '-'}</div>
                        </div>
                    </div>

                    <div class="divider"></div>
                    
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">饮食要求</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <div class="info-label">饮食类型</div>
                            <div class="info-value">${carePlan.dietary?.type || '-'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">喂食协助</div>
                            <div class="info-value">${carePlan.dietary?.feedingAssistance || '-'}</div>
                        </div>
                    </div>
                    ${(carePlan.dietary?.restrictions?.length > 0) ? `
                        <div style="margin-top: var(--space-3);">
                            <div class="info-label" style="margin-bottom: var(--space-2);">饮食限制</div>
                            <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                                ${carePlan.dietary.restrictions.map(r => `<span class="tag">${r}</span>`).join('')}
                            </div>
                        </div>
                    ` : ''}

                    <div class="divider"></div>
                    
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">特殊照护要求</h4>
                    ${(carePlan.specialCare?.length > 0) ? `
                        <ul style="margin-left: var(--space-5); color: var(--color-text);">
                            ${carePlan.specialCare.map(item => `<li style="margin-bottom: var(--space-2);">${item}</li>`).join('')}
                        </ul>
                    ` : '<span style="color: var(--color-text-muted);">无特殊要求</span>'}
                </div>
            </div>
        `;
    },

    renderTasksTab(tasks) {
        const todayTasks = tasks.filter(t => t.scheduledDate === today());
        
        return `
            <div class="card">
                <div class="card-header">
                    <div class="section-title">今日任务</div>
                    <span class="badge badge-info">${todayTasks.length} 项</span>
                </div>
                <div class="card-body">
                    ${todayTasks.length === 0 ? `
                        <div class="text-center" style="padding: var(--space-6); color: var(--color-text-muted);">
                            今日暂无任务
                        </div>
                    ` : todayTasks.map(task => `
                        <div class="task-card priority-${task.priority} ${task.status === 'completed' ? 'completed' : ''}">
                            <div class="task-header">
                                <input type="checkbox" class="task-checkbox" ${task.status === 'completed' ? 'checked' : ''} disabled>
                                <div class="task-info ${task.status === 'completed' ? 'task-completed' : ''}">
                                    <div class="task-title">${task.title}</div>
                                    <div style="font-size: 0.8rem; color: var(--color-text-muted); margin-top: 4px;">
                                        ${task.description || ''}
                                    </div>
                                </div>
                                ${CommonComponents.formatBadge(task.status, 'TASK_STATUS')}
                            </div>
                            <div class="task-meta">
                                <span class="task-time">${CommonComponents.getIcon('clock')} ${task.scheduledTime}</span>
                                <span class="task-assigned">${CommonComponents.getIcon('user')} ${task.assignedToName || '未分配'}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="card" style="margin-top: var(--space-5);">
                <div class="card-header">
                    <div class="section-title">全部任务记录</div>
                </div>
                <div class="card-body" style="padding: 0;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>任务</th>
                                <th>类型</th>
                                <th>时间</th>
                                <th>负责人</th>
                                <th>状态</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tasks.slice(0, 10).map(task => `
                                <tr>
                                    <td>${task.title}</td>
                                    <td>${getEnumLabel('TASK_TYPE', task.taskType)}</td>
                                    <td>${formatDate(task.scheduledDate)} ${task.scheduledTime}</td>
                                    <td>${task.assignedToName || '-'}</td>
                                    <td>${CommonComponents.formatBadge(task.status, 'TASK_STATUS')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    renderIncidentsTab(incidents) {
        return `
            <div class="card">
                <div class="card-header">
                    <div class="section-title">异常事件记录</div>
                    <span class="badge badge-info">${incidents.length} 条</span>
                </div>
                <div class="card-body" style="padding: 0;">
                    ${incidents.length === 0 ? `
                        <div class="text-center" style="padding: var(--space-6); color: var(--color-text-muted);">
                            暂无异常事件记录
                        </div>
                    ` : `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>日期</th>
                                    <th>事件类型</th>
                                    <th>严重程度</th>
                                    <th>地点</th>
                                    <th>状态</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${incidents.map(i => `
                                    <tr>
                                        <td>${formatDate(i.incidentDate)} ${i.incidentTime}</td>
                                        <td>${getEnumLabel('INCIDENT_TYPE', i.incidentType)}</td>
                                        <td>${CommonComponents.formatBadge(i.severity, 'INCIDENT_SEVERITY')}</td>
                                        <td>${i.location}</td>
                                        <td>${CommonComponents.formatBadge(i.status, 'INCIDENT_STATUS')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `}
                </div>
            </div>
        `;
    },

    renderFamilyTab(resident, communications) {
        return `
            <div class="card">
                <div class="card-header">
                    <div class="section-title">家属沟通记录</div>
                    <button class="btn btn-secondary btn-sm" id="newCommunicationFromDetail">
                        ${CommonComponents.getIcon('plus')} 新增
                    </button>
                </div>
                <div class="card-body">
                    ${communications.length === 0 ? `
                        <div class="text-center" style="padding: var(--space-6); color: var(--color-text-muted);">
                            暂无沟通记录
                        </div>
                    ` : `
                        <div class="timeline">
                            ${communications.map(c => `
                                <div class="timeline-item">
                                    <div class="timeline-date">${formatDate(c.date, 'YYYY-MM-DD HH:mm')}</div>
                                    <div class="timeline-title">
                                        ${c.subject}
                                        <span class="badge badge-default" style="margin-left: var(--space-2);">
                                            ${getEnumLabel('COMMUNICATION_METHOD', c.method)}
                                        </span>
                                    </div>
                                    <div class="timeline-content">
                                        <div style="margin-bottom: var(--space-2); color: var(--color-text);">
                                            与 ${c.familyMember}（${c.relation}）沟通
                                        </div>
                                        <div style="white-space: pre-wrap;">${c.content}</div>
                                        ${c.notes ? `
                                            <div style="margin-top: var(--space-2); padding: var(--space-2); background: var(--color-bg-subtle); border-radius: var(--radius-sm); font-size: 0.85rem;">
                                                <strong>备注：</strong>${c.notes}
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>
            </div>
        `;
    },

    bindDetailEvents() {
        document.getElementById('backToList')?.addEventListener('click', () => {
            App.navigateTo('residents');
        });

        document.getElementById('editResidentBtn')?.addEventListener('click', () => {
            this.openForm(stateService.get('selectedResident'));
        });

        document.getElementById('newTaskBtn')?.addEventListener('click', () => {
            App.navigateTo('dailyTasks');
        });

        document.getElementById('newIncidentBtn')?.addEventListener('click', () => {
            App.navigateTo('incidents');
        });

        document.getElementById('newCommunicationBtn')?.addEventListener('click', () => {
            App.navigateTo('familyCommunication');
        });

        document.getElementById('createCarePlanBtn')?.addEventListener('click', () => {
            App.navigateTo('carePlan');
        });

        document.getElementById('newCommunicationFromDetail')?.addEventListener('click', () => {
            App.navigateTo('familyCommunication');
        });

        document.querySelectorAll('#detailTabs .tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('#detailTabs .tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('#tabContent .tab-content').forEach(c => c.classList.remove('active'));
                
                tab.classList.add('active');
                const tabId = tab.dataset.tab;
                document.querySelector(`#tabContent .tab-content[data-tab="${tabId}"]`)?.classList.add('active');
            });
        });
    },

    async openForm(editId = null) {
        let resident = null;
        let title = '新增老人档案';
        
        if (editId) {
            resident = await apiService.getById('residents', editId);
            title = '编辑老人档案';
        }

        const modal = CommonComponents.openModal({
            title,
            large: true,
            content: this.getFormHtml(resident),
            footer: `
                <button class="btn btn-secondary" id="cancelBtn">取消</button>
                <button class="btn btn-primary" id="saveBtn">保存</button>
            `
        });

        this.bindFormEvents(modal, editId);
    },

    getFormHtml(resident) {
        return `
            <div class="form-group">
                <label class="form-label">基本信息</label>
                <div class="form-row">
                    <div>
                        <label class="form-label">姓名 <span class="required">*</span></label>
                        <input type="text" class="form-input" id="formName" value="${resident?.name || ''}" required>
                    </div>
                    <div>
                        <label class="form-label">性别 <span class="required">*</span></label>
                        <select class="form-select" id="formGender" required>
                            <option value="">请选择</option>
                            ${ENUMS.GENDER.map(g => `
                                <option value="${g.value}" ${resident?.gender === g.value ? 'selected' : ''}>${g.label}</option>
                            `).join('')}
                        </select>
                    </div>
                </div>
            </div>

            <div class="form-group">
                <div class="form-row">
                    <div>
                        <label class="form-label">出生日期 <span class="required">*</span></label>
                        <input type="date" class="form-input" id="formBirthDate" value="${resident?.birthDate || ''}" required>
                    </div>
                    <div>
                        <label class="form-label">身份证号</label>
                        <input type="text" class="form-input" id="formIdCard" value="${resident?.idCard || ''}">
                    </div>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">入住信息</label>
                <div class="form-row">
                    <div>
                        <label class="form-label">入住日期 <span class="required">*</span></label>
                        <input type="date" class="form-input" id="formAdmissionDate" value="${resident?.admissionDate || today()}" required>
                    </div>
                    <div>
                        <label class="form-label">房间号 <span class="required">*</span></label>
                        <input type="text" class="form-input" id="formRoomNumber" value="${resident?.roomNumber || ''}" required>
                    </div>
                    <div>
                        <label class="form-label">床位号 <span class="required">*</span></label>
                        <input type="text" class="form-input" id="formBedNumber" value="${resident?.bedNumber || ''}" required>
                    </div>
                </div>
            </div>

            <div class="form-group">
                <div class="form-row">
                    <div>
                        <label class="form-label">血型</label>
                        <select class="form-select" id="formBloodType">
                            <option value="">请选择</option>
                            ${ENUMS.BLOOD_TYPE.map(b => `
                                <option value="${b.value}" ${resident?.bloodType === b.value ? 'selected' : ''}>${b.label}</option>
                            `).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="form-label">婚姻状况</label>
                        <select class="form-select" id="formMaritalStatus">
                            <option value="">请选择</option>
                            ${ENUMS.MARITAL_STATUS.map(m => `
                                <option value="${m.value}" ${resident?.maritalStatus === m.value ? 'selected' : ''}>${m.label}</option>
                            `).join('')}
                        </select>
                    </div>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">过敏史（用逗号分隔）</label>
                <input type="text" class="form-input" id="formAllergies" value="${resident?.allergies?.join(', ') || ''}" placeholder="例如：青霉素, 海鲜">
            </div>

            <div class="form-group">
                <label class="form-label">慢性疾病（用逗号分隔）</label>
                <input type="text" class="form-input" id="formDiseases" value="${resident?.chronicDiseases?.join(', ') || ''}" placeholder="例如：高血压, 糖尿病">
            </div>

            <div class="divider"></div>
            
            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-4);">紧急联系人</h4>
            
            <div class="form-group">
                <div class="form-row">
                    <div>
                        <label class="form-label">姓名</label>
                        <input type="text" class="form-input" id="formEmergencyName" value="${resident?.emergencyContact?.name || ''}">
                    </div>
                    <div>
                        <label class="form-label">关系</label>
                        <input type="text" class="form-input" id="formEmergencyRelation" value="${resident?.emergencyContact?.relation || ''}">
                    </div>
                    <div>
                        <label class="form-label">电话</label>
                        <input type="tel" class="form-input" id="formEmergencyPhone" value="${resident?.emergencyContact?.phone || ''}">
                    </div>
                </div>
            </div>

            <div class="divider"></div>
            
            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-4);">主要家属</h4>
            
            <div class="form-group">
                <div class="form-row">
                    <div>
                        <label class="form-label">姓名</label>
                        <input type="text" class="form-input" id="formFamilyName" value="${resident?.primaryFamily?.name || ''}">
                    </div>
                    <div>
                        <label class="form-label">关系</label>
                        <input type="text" class="form-input" id="formFamilyRelation" value="${resident?.primaryFamily?.relation || ''}">
                    </div>
                    <div>
                        <label class="form-label">电话</label>
                        <input type="tel" class="form-input" id="formFamilyPhone" value="${resident?.primaryFamily?.phone || ''}">
                    </div>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">备注</label>
                <textarea class="form-textarea" id="formNotes" placeholder="其他需要记录的信息...">${resident?.notes || ''}</textarea>
            </div>
        `;
    },

    bindFormEvents(modal, editId) {
        modal.overlay.querySelector('#cancelBtn')?.addEventListener('click', () => modal.close());
        
        modal.overlay.querySelector('#saveBtn')?.addEventListener('click', async () => {
            const data = {
                name: document.getElementById('formName').value.trim(),
                gender: document.getElementById('formGender').value,
                birthDate: document.getElementById('formBirthDate').value,
                idCard: document.getElementById('formIdCard').value.trim(),
                roomNumber: document.getElementById('formRoomNumber').value.trim(),
                bedNumber: document.getElementById('formBedNumber').value.trim(),
                admissionDate: document.getElementById('formAdmissionDate').value,
                bloodType: document.getElementById('formBloodType').value,
                maritalStatus: document.getElementById('formMaritalStatus').value,
                allergies: document.getElementById('formAllergies').value.split(',').map(s => s.trim()).filter(s => s),
                chronicDiseases: document.getElementById('formDiseases').value.split(',').map(s => s.trim()).filter(s => s),
                emergencyContact: {
                    name: document.getElementById('formEmergencyName').value.trim(),
                    relation: document.getElementById('formEmergencyRelation').value.trim(),
                    phone: document.getElementById('formEmergencyPhone').value.trim()
                },
                primaryFamily: {
                    name: document.getElementById('formFamilyName').value.trim(),
                    relation: document.getElementById('formFamilyRelation').value.trim(),
                    phone: document.getElementById('formFamilyPhone').value.trim()
                },
                notes: document.getElementById('formNotes').value.trim(),
                status: 'active'
            };

            if (!data.name || !data.gender || !data.birthDate || !data.roomNumber || !data.bedNumber || !data.admissionDate) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            data.age = calculateAge(data.birthDate);
            data.avatar = data.name[0];

            try {
                if (editId) {
                    await apiService.update('residents', editId, data);
                    CommonComponents.showToast('成功', '老人档案已更新', 'success');
                } else {
                    await apiService.create('residents', data);
                    CommonComponents.showToast('成功', '老人档案已创建', 'success');
                }
                
                modal.close();
                this.refresh();
            } catch (error) {
                CommonComponents.showToast('错误', '保存失败：' + error.message, 'error');
            }
        });
    },

    async delete(id) {
        CommonComponents.confirm(
            '确定要删除这位老人的档案吗？此操作不可恢复。',
            async () => {
                try {
                    await apiService.delete('residents', id);
                    CommonComponents.showToast('成功', '档案已删除', 'success');
                    this.refresh();
                } catch (error) {
                    CommonComponents.showToast('错误', '删除失败：' + error.message, 'error');
                }
            }
        );
    }
};
