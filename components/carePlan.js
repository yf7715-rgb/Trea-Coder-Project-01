const CarePlan = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [plans, residents] = await Promise.all([
                apiService.getAll('carePlans'),
                apiService.getAll('residents')
            ]);
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>照护计划</h1>
                        <p>制定和管理个性化照护方案</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newPlanBtn">
                            ${CommonComponents.getIcon('plus')} 新建计划
                        </button>
                    </div>
                </div>
                
                <div class="card" style="padding: 0;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>老人</th>
                                <th>版本</th>
                                <th>照护等级</th>
                                <th>生效日期</th>
                                <th>复核日期</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${plans.length === 0 ? `
                                <tr>
                                    <td colspan="7" style="padding: var(--space-10); text-align: center;">
                                        <div class="empty-state">
                                            <div class="empty-title">暂无照护计划</div>
                                            <div class="empty-description">为老人制定个性化照护计划</div>
                                        </div>
                                    </td>
                                </tr>
                            ` : plans.map(p => `
                                <tr data-id="${p.id}">
                                    <td style="font-weight: 600;">${p.residentName}</td>
                                    <td>v${p.version}</td>
                                    <td>${getEnumLabel('NURSING_LEVEL', p.nursingLevel)}</td>
                                    <td>${formatDate(p.effectiveDate)}</td>
                                    <td>${formatDate(p.reviewDate)}</td>
                                    <td>${CommonComponents.formatBadge(p.status, 'CARE_PLAN_STATUS')}</td>
                                    <td>
                                        <div class="table-actions">
                                            <button class="action-btn" data-action="view" title="查看">
                                                ${CommonComponents.getIcon('eye')}
                                            </button>
                                            <button class="action-btn" data-action="edit" title="编辑">
                                                ${CommonComponents.getIcon('edit')}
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
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    bindEvents() {
        document.getElementById('newPlanBtn')?.addEventListener('click', () => {
            CommonComponents.showToast('信息', '请在老人详情页创建照护计划', 'info');
        });

        document.querySelectorAll('.data-table tbody tr').forEach(row => {
            const id = row.dataset.id;
            row.querySelectorAll('.action-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    if (action === 'view') this.viewDetail(id);
                });
            });
        });
    },

    async viewDetail(id) {
        const plan = await apiService.getById('carePlans', id);
        if (!plan) return;

        const modal = CommonComponents.openModal({
            title: `照护计划 - ${plan.residentName}`,
            large: true,
            content: `
                <div class="alert alert-info">
                    ${CommonComponents.getIcon('clipboard')}
                    <div class="alert-content">
                        <div class="alert-title">照护等级：${getEnumLabel('NURSING_LEVEL', plan.nursingLevel)}</div>
                        <div class="alert-message">版本 ${plan.version} · 生效日期 ${formatDate(plan.effectiveDate)}</div>
                    </div>
                </div>

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">日常照护</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">个人卫生</div>
                        <div class="info-value">${plan.dailyCare?.personalHygiene?.frequency || '-'}<br><span style="font-size: 0.8rem; color: var(--color-text-muted);">${plan.dailyCare?.personalHygiene?.details || ''}</span></div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">口腔护理</div>
                        <div class="info-value">${plan.dailyCare?.oralCare?.frequency || '-'}<br><span style="font-size: 0.8rem; color: var(--color-text-muted);">${plan.dailyCare?.oralCare?.details || ''}</span></div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">洗浴</div>
                        <div class="info-value">${plan.dailyCare?.bathing?.frequency || '-'}<br><span style="font-size: 0.8rem; color: var(--color-text-muted);">${plan.dailyCare?.bathing?.details || ''}</span></div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">穿衣协助</div>
                        <div class="info-value">${plan.dailyCare?.dressing?.assistance || '-'}<br><span style="font-size: 0.8rem; color: var(--color-text-muted);">${plan.dailyCare?.dressing?.details || ''}</span></div>
                    </div>
                </div>

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">饮食要求</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">饮食类型</div>
                        <div class="info-value">${plan.dietary?.type || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">喂食协助</div>
                        <div class="info-value">${plan.dietary?.feedingAssistance || '-'}</div>
                    </div>
                </div>
                ${(plan.dietary?.restrictions?.length > 0) ? `
                    <div style="margin-top: var(--space-3);">
                        <div class="info-label" style="margin-bottom: var(--space-2);">饮食限制</div>
                        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                            ${plan.dietary.restrictions.map(r => `<span class="tag">${r}</span>`).join('')}
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">用药管理</h4>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">给药方式</div>
                        <div class="info-value">${plan.medication?.administration || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">监督级别</div>
                        <div class="info-value">${plan.medication?.supervision || '-'}</div>
                    </div>
                </div>

                ${(plan.specialCare?.length > 0) ? `
                    <div class="divider"></div>
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">特殊照护要求</h4>
                    <ul style="margin-left: var(--space-5); color: var(--color-text);">
                        ${plan.specialCare.map(item => `<li style="margin-bottom: var(--space-2);">${item}</li>`).join('')}
                    </ul>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">制定人</div>
                        <div class="info-value">${plan.createdBy || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">下次复核日期</div>
                        <div class="info-value">${formatDate(plan.reviewDate)}</div>
                    </div>
                </div>
            `
        });
    }
};

const DailyTasks = {
    currentFilter: { status: '', priority: '', date: today() },
    
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [tasks, residents, users] = await Promise.all([
                apiService.getAll('dailyTasks'),
                apiService.getAll('residents'),
                apiService.getAll('users')
            ]);
            
            const todayTasks = tasks.filter(t => t.scheduledDate === this.currentFilter.date);
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>护理任务</h1>
                        <p>管理每日护理任务执行情况</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newTaskBtn">
                            ${CommonComponents.getIcon('plus')} 新建任务
                        </button>
                    </div>
                </div>
                
                <div class="filter-bar">
                    <div class="filter-item">
                        <span class="filter-label">日期</span>
                        <input type="date" class="select" id="filterDate" value="${this.currentFilter.date}">
                    </div>
                    <div class="filter-item">
                        <span class="filter-label">状态</span>
                        <select class="select" id="filterStatus">
                            <option value="">全部状态</option>
                            ${ENUMS.TASK_STATUS.map(s => `
                                <option value="${s.value}" ${this.currentFilter.status === s.value ? 'selected' : ''}>${s.label}</option>
                            `).join('')}
                        </select>
                    </div>
                    <div class="filter-item">
                        <span class="filter-label">优先级</span>
                        <select class="select" id="filterPriority">
                            <option value="">全部优先级</option>
                            ${ENUMS.TASK_PRIORITY.map(p => `
                                <option value="${p.value}" ${this.currentFilter.priority === p.value ? 'selected' : ''}>${p.label}</option>
                            `).join('')}
                        </select>
                    </div>
                    <div class="filter-item" style="margin-left: auto;">
                        <span class="badge badge-success">${todayTasks.filter(t => t.status === 'completed').length} 已完成</span>
                        <span class="badge badge-warning" style="margin-left: var(--space-2);">${todayTasks.filter(t => ['pending', 'in_progress'].includes(t.status)).length} 待处理</span>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div class="card-title">${formatDate(this.currentFilter.date, 'YYYY年MM月DD日')} 任务</div>
                    </div>
                    <div class="card-body">
                        ${todayTasks.length === 0 ? `
                            <div class="empty-state" style="padding: var(--space-6);">
                                <div class="empty-title">今日暂无任务</div>
                                <div class="empty-description">点击上方按钮创建新的护理任务</div>
                            </div>
                        ` : todayTasks.map(task => `
                            <div class="task-card priority-${task.priority} ${task.status === 'completed' ? 'completed' : ''}" data-id="${task.id}">
                                <div class="task-header">
                                    <input type="checkbox" class="task-checkbox" data-task-id="${task.id}" ${task.status === 'completed' ? 'checked' : ''}>
                                    <div class="task-info ${task.status === 'completed' ? 'task-completed' : ''}">
                                        <div class="task-title">${task.title}</div>
                                        <div style="font-size: 0.8rem; color: var(--color-text-muted); margin-top: 4px;">
                                            ${task.residentName} · ${getEnumLabel('TASK_TYPE', task.taskType)}
                                            ${task.description ? ` · ${task.description}` : ''}
                                        </div>
                                    </div>
                                    <div style="display: flex; gap: var(--space-2); align-items: center;">
                                        ${CommonComponents.formatBadge(task.priority === 'high' ? 'error' : task.priority === 'medium' ? 'warning' : 'info', task.priority === 'high' ? 'ERROR' : task.priority === 'medium' ? 'WARNING' : 'INFO')}
                                        ${CommonComponents.formatBadge(task.status, 'TASK_STATUS')}
                                    </div>
                                </div>
                                <div class="task-meta">
                                    <span class="task-time">${CommonComponents.getIcon('clock')} ${task.scheduledTime}</span>
                                    <span class="task-assigned">${CommonComponents.getIcon('user')} ${task.assignedToName || '未分配'}</span>
                                    ${task.notes ? `<span class="task-time">${task.notes}</span>` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="card" style="margin-top: var(--space-5);">
                    <div class="card-header">
                        <div class="card-title">全部任务记录</div>
                    </div>
                    <div class="card-body" style="padding: 0;">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>老人</th>
                                    <th>任务</th>
                                    <th>类型</th>
                                    <th>时间</th>
                                    <th>负责人</th>
                                    <th>优先级</th>
                                    <th>状态</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tasks.slice(0, 20).map(task => `
                                    <tr>
                                        <td>${task.residentName}</td>
                                        <td>${task.title}</td>
                                        <td>${getEnumLabel('TASK_TYPE', task.taskType)}</td>
                                        <td>${formatDate(task.scheduledDate)} ${task.scheduledTime}</td>
                                        <td>${task.assignedToName || '-'}</td>
                                        <td>${getEnumLabel('TASK_PRIORITY', task.priority)}</td>
                                        <td>${CommonComponents.formatBadge(task.status, 'TASK_STATUS')}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            this.bindEvents(residents, users);
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    bindEvents(residents, users) {
        document.getElementById('newTaskBtn')?.addEventListener('click', () => {
            this.openForm(null, residents, users);
        });

        document.getElementById('filterDate')?.addEventListener('change', (e) => {
            this.currentFilter.date = e.target.value;
            this.refresh();
        });

        document.getElementById('filterStatus')?.addEventListener('change', (e) => {
            this.currentFilter.status = e.target.value;
            this.refresh();
        });

        document.getElementById('filterPriority')?.addEventListener('change', (e) => {
            this.currentFilter.priority = e.target.value;
            this.refresh();
        });

        document.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', async (e) => {
                const taskId = e.target.dataset.taskId;
                const newStatus = e.target.checked ? 'completed' : 'pending';
                const currentUser = stateService.get('currentUser');
                
                try {
                    await apiService.update('dailyTasks', taskId, {
                        status: newStatus,
                        completedAt: newStatus === 'completed' ? now() : '',
                        completedBy: newStatus === 'completed' ? currentUser?.name : ''
                    });
                    CommonComponents.showToast('成功', `任务已${newStatus === 'completed' ? '完成' : '取消完成'}`, 'success');
                    this.refresh();
                } catch (error) {
                    CommonComponents.showToast('错误', '操作失败：' + error.message, 'error');
                    e.target.checked = !e.target.checked;
                }
            });
        });
    },

    async refresh() {
        const container = document.getElementById('contentArea');
        await this.render(container);
    },

    async openForm(editId = null, residents, users) {
        let task = null;
        let title = '新建护理任务';
        
        const modal = CommonComponents.openModal({
            title,
            content: `
                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">选择老人 <span class="required">*</span></label>
                            <select class="form-select" id="formResident" required>
                                <option value="">请选择</option>
                                ${residents.map(r => `
                                    <option value="${r.id}" data-name="${r.name}">${r.name}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">任务类型 <span class="required">*</span></label>
                            <select class="form-select" id="formType" required>
                                <option value="">请选择</option>
                                ${ENUMS.TASK_TYPE.map(t => `
                                    <option value="${t.value}">${t.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">任务标题 <span class="required">*</span></label>
                    <input type="text" class="form-input" id="formTitle" required placeholder="例如：晨间护理">
                </div>

                <div class="form-group">
                    <label class="form-label">任务描述</label>
                    <textarea class="form-textarea" id="formDescription" placeholder="详细描述任务内容..."></textarea>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">执行日期 <span class="required">*</span></label>
                            <input type="date" class="form-input" id="formDate" value="${today()}" required>
                        </div>
                        <div>
                            <label class="form-label">执行时间 <span class="required">*</span></label>
                            <input type="time" class="form-input" id="formTime" value="08:00" required>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">优先级</label>
                            <select class="form-select" id="formPriority">
                                ${ENUMS.TASK_PRIORITY.map(p => `
                                    <option value="${p.value}" ${p.value === 'normal' ? 'selected' : ''}>${p.label}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">负责人</label>
                            <select class="form-select" id="formAssigned">
                                <option value="">请选择</option>
                                ${users.filter(u => ['nurse', 'head_nurse'].includes(u.role)).map(u => `
                                    <option value="${u.id}" data-name="${u.name}">${u.name} - ${getEnumLabel('USER_ROLES', u.role)}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">备注</label>
                    <textarea class="form-textarea" id="formNotes" placeholder="其他需要注意的事项..."></textarea>
                </div>
            `,
            footer: `
                <button class="btn btn-secondary" id="cancelBtn">取消</button>
                <button class="btn btn-primary" id="saveBtn">保存</button>
            `
        });

        modal.overlay.querySelector('#cancelBtn')?.addEventListener('click', () => modal.close());
        
        modal.overlay.querySelector('#saveBtn')?.addEventListener('click', async () => {
            const residentSelect = document.getElementById('formResident');
            const assignedSelect = document.getElementById('formAssigned');
            
            const residentId = residentSelect.value;
            const residentOption = residentSelect.options[residentSelect.selectedIndex];
            const assignedId = assignedSelect.value;
            const assignedOption = assignedSelect.options[assignedSelect.selectedIndex];

            const data = {
                residentId,
                residentName: residentOption?.dataset.name || '',
                taskType: document.getElementById('formType').value,
                title: document.getElementById('formTitle').value,
                description: document.getElementById('formDescription').value,
                scheduledDate: document.getElementById('formDate').value,
                scheduledTime: document.getElementById('formTime').value,
                priority: document.getElementById('formPriority').value,
                assignedTo: assignedId,
                assignedToName: assignedOption?.dataset.name || '',
                status: 'pending',
                notes: document.getElementById('formNotes').value,
                recurrence: 'none'
            };

            if (!data.residentId || !data.taskType || !data.title || !data.scheduledDate || !data.scheduledTime) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                await apiService.create('dailyTasks', data);
                CommonComponents.showToast('成功', '任务已创建', 'success');
                modal.close();
                this.refresh();
            } catch (error) {
                CommonComponents.showToast('错误', '保存失败：' + error.message, 'error');
            }
        });
    }
};

const Incidents = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [incidents, residents] = await Promise.all([
                apiService.getAll('incidents'),
                apiService.getAll('residents')
            ]);
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>异常事件</h1>
                        <p>记录和管理各类异常事件</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newIncidentBtn">
                            ${CommonComponents.getIcon('plus')} 记录事件
                        </button>
                    </div>
                </div>

                ${incidents.some(i => ['open', 'investigating'].includes(i.status)) ? `
                    <div class="alert alert-warning" style="margin-bottom: var(--space-5);">
                        ${CommonComponents.getIcon('alert')}
                        <div class="alert-content">
                            <div class="alert-title">有 ${incidents.filter(i => ['open', 'investigating'].includes(i.status)).length} 个事件待处理</div>
                            <div class="alert-message">请及时跟进处理中的异常事件</div>
                        </div>
                    </div>
                ` : ''}
                
                <div class="card" style="padding: 0;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>日期</th>
                                <th>老人</th>
                                <th>事件类型</th>
                                <th>地点</th>
                                <th>严重程度</th>
                                <th>是否通知家属</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${incidents.length === 0 ? `
                                <tr>
                                    <td colspan="8" style="padding: var(--space-10); text-align: center;">
                                        <div class="empty-state">
                                            <div class="empty-title">暂无异常事件</div>
                                            <div class="empty-description">所有老人情况正常</div>
                                        </div>
                                    </td>
                                </tr>
                            ` : incidents.map(i => `
                                <tr data-id="${i.id}">
                                    <td>${formatDate(i.incidentDate)} ${i.incidentTime}</td>
                                    <td style="font-weight: 600;">${i.residentName}</td>
                                    <td>${getEnumLabel('INCIDENT_TYPE', i.incidentType)}</td>
                                    <td>${i.location}</td>
                                    <td>${CommonComponents.formatBadge(i.severity, 'INCIDENT_SEVERITY')}</td>
                                    <td>${i.notifiedFamily ? '<span class="badge badge-success">已通知</span>' : '<span class="badge badge-default">未通知</span>'}</td>
                                    <td>${CommonComponents.formatBadge(i.status, 'INCIDENT_STATUS')}</td>
                                    <td>
                                        <div class="table-actions">
                                            <button class="action-btn" data-action="view" title="查看">
                                                ${CommonComponents.getIcon('eye')}
                                            </button>
                                            <button class="action-btn" data-action="edit" title="编辑">
                                                ${CommonComponents.getIcon('edit')}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;

            this.bindEvents(residents);
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    bindEvents(residents) {
        document.getElementById('newIncidentBtn')?.addEventListener('click', () => {
            this.openForm(null, residents);
        });

        document.querySelectorAll('.data-table tbody tr').forEach(row => {
            const id = row.dataset.id;
            row.querySelectorAll('.action-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    if (action === 'view') this.viewDetail(id);
                    else if (action === 'edit') this.openForm(id, residents);
                });
            });
        });
    },

    async viewDetail(id) {
        const incident = await apiService.getById('incidents', id);
        if (!incident) return;

        const modal = CommonComponents.openModal({
            title: `事件详情 - ${incident.residentName}`,
            large: true,
            content: `
                <div class="alert alert-${incident.severity === 'high' || incident.severity === 'critical' ? 'error' : 'warning'}">
                    ${CommonComponents.getIcon('alert')}
                    <div class="alert-content">
                        <div class="alert-title">${getEnumLabel('INCIDENT_TYPE', incident.incidentType)} - ${getEnumLabel('INCIDENT_SEVERITY', incident.severity)}</div>
                        <div class="alert-message">${formatDate(incident.incidentDate, 'YYYY-MM-DD HH:mm')} · ${incident.location}</div>
                    </div>
                </div>

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">事件描述</h4>
                <div class="card" style="margin-bottom: var(--space-4);">
                    <div class="card-body">
                        <p style="color: var(--color-text); white-space: pre-wrap;">${incident.description}</p>
                    </div>
                </div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">立即采取的措施</h4>
                <div class="card" style="margin-bottom: var(--space-4);">
                    <div class="card-body">
                        ${(incident.immediateActions?.length > 0) ? `
                            <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                ${incident.immediateActions.map(a => `<li style="margin-bottom: var(--space-2);">${a}</li>`).join('')}
                            </ul>
                        ` : '<span style="color: var(--color-text-muted);">无</span>'}
                    </div>
                </div>

                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">受伤情况</div>
                        <div class="info-value">${(incident.injuries?.length > 0) ? incident.injuries.join(', ') : '无'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">目击者</div>
                        <div class="info-value">${(incident.witnesses?.length > 0) ? incident.witnesses.join(', ') : '无'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">通知家属</div>
                        <div class="info-value">${incident.notifiedFamily ? `是 (${formatDate(incident.familyNotificationTime, 'YYYY-MM-DD HH:mm')})` : '否'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">医疗处理</div>
                        <div class="info-value">${incident.medicalTreatment || '无'}</div>
                    </div>
                </div>

                ${incident.outcome ? `
                    <div class="divider"></div>
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">处理结果</h4>
                    <div class="card">
                        <div class="card-body">
                            <p style="color: var(--color-text);">${incident.outcome}</p>
                        </div>
                    </div>
                ` : ''}

                ${incident.followUpRequired ? `
                    <div class="divider"></div>
                    <div class="alert alert-info">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">需要跟进</div>
                            <div class="alert-message">${incident.followUpActions || '待制定具体跟进措施'}</div>
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">报告人</div>
                        <div class="info-value">${incident.reportedBy || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">报告时间</div>
                        <div class="info-value">${formatDate(incident.reportedAt, 'YYYY-MM-DD HH:mm')}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">当前状态</div>
                        <div class="info-value">${CommonComponents.formatBadge(incident.status, 'INCIDENT_STATUS')}</div>
                    </div>
                </div>
            `
        });
    },

    async openForm(editId = null, residents) {
        let incident = null;
        let title = '记录异常事件';
        
        if (editId) {
            incident = await apiService.getById('incidents', editId);
            title = '编辑事件记录';
        }

        const modal = CommonComponents.openModal({
            title,
            large: true,
            content: `
                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">选择老人 <span class="required">*</span></label>
                            <select class="form-select" id="formResident" required>
                                <option value="">请选择</option>
                                ${residents.map(r => `
                                    <option value="${r.id}" data-name="${r.name}" ${incident?.residentId === r.id ? 'selected' : ''}>${r.name}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">事件类型 <span class="required">*</span></label>
                            <select class="form-select" id="formType" required>
                                <option value="">请选择</option>
                                ${ENUMS.INCIDENT_TYPE.map(t => `
                                    <option value="${t.value}" ${incident?.incidentType === t.value ? 'selected' : ''}>${t.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">发生日期 <span class="required">*</span></label>
                            <input type="date" class="form-input" id="formDate" value="${incident?.incidentDate || today()}" required>
                        </div>
                        <div>
                            <label class="form-label">发生时间 <span class="required">*</span></label>
                            <input type="time" class="form-input" id="formTime" value="${incident?.incidentTime || ''}" required>
                        </div>
                        <div>
                            <label class="form-label">严重程度 <span class="required">*</span></label>
                            <select class="form-select" id="formSeverity" required>
                                ${ENUMS.INCIDENT_SEVERITY.map(s => `
                                    <option value="${s.value}" ${incident?.severity === s.value ? 'selected' : ''}>${s.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">发生地点 <span class="required">*</span></label>
                    <input type="text" class="form-input" id="formLocation" value="${incident?.location || ''}" required placeholder="例如：302房间、活动大厅">
                </div>

                <div class="form-group">
                    <label class="form-label">事件描述 <span class="required">*</span></label>
                    <textarea class="form-textarea" id="formDescription" required placeholder="详细描述事件发生的经过...">${incident?.description || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">立即采取的措施（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formActions" value="${incident?.immediateActions?.join(', ') || ''}" placeholder="例如：立即扶起, 检查身体, 测量生命体征">
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">受伤情况（用逗号分隔）</label>
                            <input type="text" class="form-input" id="formInjuries" value="${incident?.injuries?.join(', ') || ''}" placeholder="例如：擦伤, 扭伤">
                        </div>
                        <div>
                            <label class="form-label">目击者（用逗号分隔）</label>
                            <input type="text" class="form-input" id="formWitnesses" value="${incident?.witnesses?.join(', ') || ''}" placeholder="例如：王芳, 张伟">
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div style="display: flex; align-items: center; gap: var(--space-3);">
                        <input type="checkbox" id="formNotifyFamily" ${incident?.notifiedFamily ? 'checked' : ''}>
                        <label for="formNotifyFamily" style="margin: 0; cursor: pointer;">已通知家属</label>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">医疗处理情况</label>
                    <textarea class="form-textarea" id="formMedical" placeholder="医生诊断、治疗措施等...">${incident?.medicalTreatment || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">处理结果</label>
                    <textarea class="form-textarea" id="formOutcome" placeholder="当前处理结果...">${incident?.outcome || ''}</textarea>
                </div>

                <div class="form-group">
                    <div style="display: flex; align-items: center; gap: var(--space-3);">
                        <input type="checkbox" id="formFollowUp" ${incident?.followUpRequired ? 'checked' : ''}>
                        <label for="formFollowUp" style="margin: 0; cursor: pointer;">需要后续跟进</label>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">跟进措施</label>
                    <textarea class="form-textarea" id="formFollowUpActions" placeholder="制定具体的跟进措施...">${incident?.followUpActions || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">事件状态</label>
                    <select class="form-select" id="formStatus">
                        ${ENUMS.INCIDENT_STATUS.map(s => `
                            <option value="${s.value}" ${incident?.status === s.value ? 'selected' : ''}>${s.label}</option>
                        `).join('')}
                    </select>
                </div>
            `,
            footer: `
                <button class="btn btn-secondary" id="cancelBtn">取消</button>
                <button class="btn btn-primary" id="saveBtn">保存</button>
            `
        });

        modal.overlay.querySelector('#cancelBtn')?.addEventListener('click', () => modal.close());
        
        modal.overlay.querySelector('#saveBtn')?.addEventListener('click', async () => {
            const residentSelect = document.getElementById('formResident');
            const residentId = residentSelect.value;
            const residentOption = residentSelect.options[residentSelect.selectedIndex];

            const data = {
                residentId,
                residentName: residentOption?.dataset.name || '',
                incidentType: document.getElementById('formType').value,
                incidentDate: document.getElementById('formDate').value,
                incidentTime: document.getElementById('formTime').value,
                location: document.getElementById('formLocation').value,
                severity: document.getElementById('formSeverity').value,
                description: document.getElementById('formDescription').value,
                immediateActions: document.getElementById('formActions').value.split(',').map(s => s.trim()).filter(s => s),
                injuries: document.getElementById('formInjuries').value.split(',').map(s => s.trim()).filter(s => s),
                witnesses: document.getElementById('formWitnesses').value.split(',').map(s => s.trim()).filter(s => s),
                notifiedStaff: [],
                notifiedFamily: document.getElementById('formNotifyFamily').checked,
                familyNotificationTime: document.getElementById('formNotifyFamily').checked ? now() : '',
                medicalTreatment: document.getElementById('formMedical').value,
                outcome: document.getElementById('formOutcome').value,
                followUpRequired: document.getElementById('formFollowUp').checked,
                followUpActions: document.getElementById('formFollowUpActions').value,
                status: document.getElementById('formStatus').value,
                reportedBy: stateService.get('currentUser')?.name,
                reportedAt: now()
            };

            if (!data.residentId || !data.incidentType || !data.incidentDate || !data.incidentTime || !data.location || !data.description) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                if (editId) {
                    await apiService.update('incidents', editId, data);
                    CommonComponents.showToast('成功', '事件记录已更新', 'success');
                } else {
                    await apiService.create('incidents', data);
                    CommonComponents.showToast('成功', '事件已记录', 'success');
                }
                
                modal.close();
                this.refresh();
            } catch (error) {
                CommonComponents.showToast('错误', '保存失败：' + error.message, 'error');
            }
        });
    },

    async refresh() {
        const container = document.getElementById('contentArea');
        await this.render(container);
    }
};
