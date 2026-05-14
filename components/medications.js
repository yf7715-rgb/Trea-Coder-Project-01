const Medications = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [medications, administrations, residents] = await Promise.all([
                apiService.getAll('medications'),
                apiService.getAll('medicationAdministrations'),
                apiService.getAll('residents')
            ]);
            
            const todayAdministrations = administrations.filter(a => a.scheduledDate === today());
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>用药提醒</h1>
                        <p>管理老人用药计划和执行记录</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newMedicationBtn">
                            ${CommonComponents.getIcon('plus')} 新增用药
                        </button>
                    </div>
                </div>

                <div class="alert alert-info" style="margin-bottom: var(--space-5);">
                    ${CommonComponents.getIcon('pill')}
                    <div class="alert-content">
                        <div class="alert-title">今日用药提醒</div>
                        <div class="alert-message">
                            共 ${todayAdministrations.length} 次用药 · 
                            已执行 ${todayAdministrations.filter(a => a.status === 'administered').length} 次 · 
                            待执行 ${todayAdministrations.filter(a => a.status === 'pending').length} 次
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div class="card-title">在用药物</div>
                    </div>
                    <div class="card-body" style="padding: 0;">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>老人</th>
                                    <th>药品名称</th>
                                    <th>剂量</th>
                                    <th>用法</th>
                                    <th>频次</th>
                                    <th>用药时间</th>
                                    <th>状态</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${medications.length === 0 ? `
                                    <tr>
                                        <td colspan="8" style="padding: var(--space-10); text-align: center;">
                                            <div class="empty-state">
                                                <div class="empty-title">暂无用药记录</div>
                                                <div class="empty-description">添加老人的用药计划</div>
                                            </div>
                                        </td>
                                    </tr>
                                ` : medications.filter(m => m.status === 'active').map(m => `
                                    <tr data-id="${m.id}">
                                        <td style="font-weight: 600;">${m.residentName}</td>
                                        <td>
                                            <div>${m.name}</div>
                                            <div style="font-size: 0.75rem; color: var(--color-text-muted);">${m.genericName || ''}</div>
                                        </td>
                                        <td>${m.dosage}${m.unit}</td>
                                        <td>${m.route}</td>
                                        <td>${m.frequency}</td>
                                        <td>
                                            <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                                                ${(m.times || []).map(t => `<span class="tag">${t}</span>`).join('')}
                                            </div>
                                        </td>
                                        <td>${CommonComponents.formatBadge(m.status, 'CARE_PLAN_STATUS')}</td>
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
                </div>
            `;

            this.bindEvents(residents);
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    bindEvents(residents) {
        document.getElementById('newMedicationBtn')?.addEventListener('click', () => {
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
        const medication = await apiService.getById('medications', id);
        if (!medication) return;

        const modal = CommonComponents.openModal({
            title: `用药详情 - ${medication.residentName}`,
            content: `
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">药品名称</div>
                        <div class="info-value">${medication.name}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">通用名</div>
                        <div class="info-value">${medication.genericName || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">剂量</div>
                        <div class="info-value">${medication.dosage}${medication.unit}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">给药途径</div>
                        <div class="info-value">${medication.route}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">使用频次</div>
                        <div class="info-value">${medication.frequency}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">用药时间</div>
                        <div class="info-value">${(medication.times || []).join(', ')}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">开始日期</div>
                        <div class="info-value">${formatDate(medication.startDate)}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">结束日期</div>
                        <div class="info-value">${formatDate(medication.endDate)}</div>
                    </div>
                </div>

                <div class="divider"></div>

                ${medication.administrationInstructions ? `
                    <div class="alert alert-info">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">给药说明</div>
                            <div class="alert-message">${medication.administrationInstructions}</div>
                        </div>
                    </div>
                ` : ''}

                ${(medication.sideEffects?.length > 0) ? `
                    <div class="mt-4">
                        <div class="info-label" style="margin-bottom: var(--space-2);">可能的副作用</div>
                        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                            ${medication.sideEffects.map(s => `<span class="badge badge-warning">${s}</span>`).join('')}
                        </div>
                    </div>
                ` : ''}

                ${(medication.warnings?.length > 0) ? `
                    <div class="mt-4">
                        <div class="info-label" style="margin-bottom: var(--space-2);">注意事项</div>
                        <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                            ${medication.warnings.map(w => `<span class="badge badge-error">${w}</span>`).join('')}
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">开方医生</div>
                        <div class="info-value">${medication.prescribingDoctor || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">处方号</div>
                        <div class="info-value">${medication.prescriptionNumber || '-'}</div>
                    </div>
                </div>
            `
        });
    },

    async openForm(editId = null, residents) {
        let medication = null;
        let title = '新增用药记录';
        
        if (editId) {
            medication = await apiService.getById('medications', editId);
            title = '编辑用药记录';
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
                                    <option value="${r.id}" data-name="${r.name}" ${medication?.residentId === r.id ? 'selected' : ''}>${r.name}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">药品名称 <span class="required">*</span></label>
                            <input type="text" class="form-input" id="formName" value="${medication?.name || ''}" required placeholder="例如：氨氯地平">
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">通用名</label>
                            <input type="text" class="form-input" id="formGenericName" value="${medication?.genericName || ''}" placeholder="例如：苯磺酸氨氯地平">
                        </div>
                        <div>
                            <label class="form-label">剂量 <span class="required">*</span></label>
                            <input type="text" class="form-input" id="formDosage" value="${medication?.dosage || ''}" required placeholder="例如：5">
                        </div>
                        <div>
                            <label class="form-label">单位 <span class="required">*</span></label>
                            <select class="form-select" id="formUnit" required>
                                <option value="mg" ${medication?.unit === 'mg' ? 'selected' : ''}>mg</option>
                                <option value="g" ${medication?.unit === 'g' ? 'selected' : ''}>g</option>
                                <option value="ml" ${medication?.unit === 'ml' ? 'selected' : ''}>ml</option>
                                <option value="片" ${medication?.unit === '片' ? 'selected' : ''}>片</option>
                                <option value="粒" ${medication?.unit === '粒' ? 'selected' : ''}>粒</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">给药途径 <span class="required">*</span></label>
                            <select class="form-select" id="formRoute" required>
                                <option value="口服" ${medication?.route === '口服' ? 'selected' : ''}>口服</option>
                                <option value="舌下" ${medication?.route === '舌下' ? 'selected' : ''}>舌下含服</option>
                                <option value="外用" ${medication?.route === '外用' ? 'selected' : ''}>外用</option>
                                <option value="注射" ${medication?.route === '注射' ? 'selected' : ''}>注射</option>
                                <option value="吸入" ${medication?.route === '吸入' ? 'selected' : ''}>吸入</option>
                            </select>
                        </div>
                        <div>
                            <label class="form-label">使用频次 <span class="required">*</span></label>
                            <select class="form-select" id="formFrequency" required>
                                <option value="每日一次" ${medication?.frequency === '每日一次' ? 'selected' : ''}>每日一次</option>
                                <option value="每日二次" ${medication?.frequency === '每日二次' ? 'selected' : ''}>每日二次</option>
                                <option value="每日三次" ${medication?.frequency === '每日三次' ? 'selected' : ''}>每日三次</option>
                                <option value="每日四次" ${medication?.frequency === '每日四次' ? 'selected' : ''}>每日四次</option>
                                <option value="必要时" ${medication?.frequency === '必要时' ? 'selected' : ''}>必要时</option>
                                <option value="睡前" ${medication?.frequency === '睡前' ? 'selected' : ''}>睡前</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">用药时间（用逗号分隔，如：08:00, 12:00, 18:00）</label>
                    <input type="text" class="form-input" id="formTimes" value="${(medication?.times || []).join(', ')}" placeholder="例如：08:00, 12:00, 18:00">
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">开始日期 <span class="required">*</span></label>
                            <input type="date" class="form-input" id="formStartDate" value="${medication?.startDate || today()}" required>
                        </div>
                        <div>
                            <label class="form-label">结束日期</label>
                            <input type="date" class="form-input" id="formEndDate" value="${medication?.endDate || ''}">
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">给药说明</label>
                    <textarea class="form-textarea" id="formInstructions" placeholder="特殊给药要求，如：饭后服用、不能掰开等...">${medication?.administrationInstructions || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">可能的副作用（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formSideEffects" value="${(medication?.sideEffects || []).join(', ')}" placeholder="例如：头晕, 恶心">
                </div>

                <div class="form-group">
                    <label class="form-label">注意事项（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formWarnings" value="${(medication?.warnings || []).join(', ')}" placeholder="例如：监测血压, 避免饮酒">
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">开方医生</label>
                            <input type="text" class="form-input" id="formDoctor" value="${medication?.prescribingDoctor || ''}">
                        </div>
                        <div>
                            <label class="form-label">处方号</label>
                            <input type="text" class="form-input" id="formPrescription" value="${medication?.prescriptionNumber || ''}">
                        </div>
                    </div>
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
                name: document.getElementById('formName').value,
                genericName: document.getElementById('formGenericName').value,
                dosage: document.getElementById('formDosage').value,
                unit: document.getElementById('formUnit').value,
                route: document.getElementById('formRoute').value,
                frequency: document.getElementById('formFrequency').value,
                times: document.getElementById('formTimes').value.split(',').map(s => s.trim()).filter(s => s),
                startDate: document.getElementById('formStartDate').value,
                endDate: document.getElementById('formEndDate').value,
                prescribingDoctor: document.getElementById('formDoctor').value,
                prescriptionNumber: document.getElementById('formPrescription').value,
                administrationInstructions: document.getElementById('formInstructions').value,
                sideEffects: document.getElementById('formSideEffects').value.split(',').map(s => s.trim()).filter(s => s),
                warnings: document.getElementById('formWarnings').value.split(',').map(s => s.trim()).filter(s => s),
                status: 'active'
            };

            if (!data.residentId || !data.name || !data.dosage || !data.route || !data.frequency) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                if (editId) {
                    await apiService.update('medications', editId, data);
                    CommonComponents.showToast('成功', '用药记录已更新', 'success');
                } else {
                    await apiService.create('medications', data);
                    CommonComponents.showToast('成功', '用药记录已添加', 'success');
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

const FamilyCommunication = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [communications, residents] = await Promise.all([
                apiService.getAll('familyCommunications'),
                apiService.getAll('residents')
            ]);
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>家属沟通</h1>
                        <p>记录与家属的所有沟通内容</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newCommunicationBtn">
                            ${CommonComponents.getIcon('plus')} 记录沟通
                        </button>
                    </div>
                </div>

                ${communications.some(c => c.followUpRequired && c.status !== 'completed') ? `
                    <div class="alert alert-warning" style="margin-bottom: var(--space-5);">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">有需要跟进的沟通</div>
                            <div class="alert-message">请及时处理需要跟进的沟通事项</div>
                        </div>
                    </div>
                ` : ''}
                
                <div class="card" style="padding: 0;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>日期</th>
                                <th>老人</th>
                                <th>家属</th>
                                <th>沟通类型</th>
                                <th>主题</th>
                                <th>方式</th>
                                <th>是否需跟进</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${communications.length === 0 ? `
                                <tr>
                                    <td colspan="8" style="padding: var(--space-10); text-align: center;">
                                        <div class="empty-state">
                                            <div class="empty-title">暂无沟通记录</div>
                                            <div class="empty-description">记录与家属的每一次重要沟通</div>
                                        </div>
                                    </td>
                                </tr>
                            ` : communications.map(c => `
                                <tr data-id="${c.id}">
                                    <td>${formatDate(c.date, 'YYYY-MM-DD HH:mm')}</td>
                                    <td style="font-weight: 600;">${c.residentName}</td>
                                    <td>${c.familyMember}<br><span style="font-size: 0.75rem; color: var(--color-text-muted);">${c.relation}</span></td>
                                    <td>${getEnumLabel('COMMUNICATION_TYPE', c.communicationType)}</td>
                                    <td>${c.subject}</td>
                                    <td>${getEnumLabel('COMMUNICATION_METHOD', c.method)}</td>
                                    <td>${c.followUpRequired ? '<span class="badge badge-warning">需要跟进</span>' : '<span class="badge badge-success">无需</span>'}</td>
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
        document.getElementById('newCommunicationBtn')?.addEventListener('click', () => {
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
        const comm = await apiService.getById('familyCommunications', id);
        if (!comm) return;

        const modal = CommonComponents.openModal({
            title: `沟通记录 - ${comm.residentName}`,
            large: true,
            content: `
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">老人</div>
                        <div class="info-value">${comm.residentName}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">家属</div>
                        <div class="info-value">${comm.familyMember}（${comm.relation}）</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">沟通时间</div>
                        <div class="info-value">${formatDate(comm.date, 'YYYY-MM-DD HH:mm')}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">沟通方式</div>
                        <div class="info-value">${getEnumLabel('COMMUNICATION_METHOD', comm.method)}</div>
                    </div>
                </div>

                <div class="divider"></div>

                <div class="alert alert-info">
                    ${CommonComponents.getIcon('message')}
                    <div class="alert-content">
                        <div class="alert-title">${getEnumLabel('COMMUNICATION_TYPE', comm.communicationType)} - ${comm.subject}</div>
                    </div>
                </div>

                <div class="card" style="margin-top: var(--space-4);">
                    <div class="card-body">
                        <div style="white-space: pre-wrap; color: var(--color-text);">${comm.content}</div>
                    </div>
                </div>

                ${comm.notes ? `
                    <div class="card" style="margin-top: var(--space-4); background: var(--color-bg-subtle);">
                        <div class="card-body">
                            <div class="info-label" style="margin-bottom: var(--space-2);">备注</div>
                            <div style="color: var(--color-text);">${comm.notes}</div>
                        </div>
                    </div>
                ` : ''}

                ${comm.followUpRequired ? `
                    <div class="divider"></div>
                    <div class="alert alert-warning">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">需要跟进</div>
                            <div class="alert-message">
                                跟进日期：${comm.followUpDate ? formatDate(comm.followUpDate) : '待安排'}
                                ${comm.followUpActions ? `<br>跟进事项：${comm.followUpActions}` : ''}
                            </div>
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">发起方</div>
                        <div class="info-value">${comm.initiatedBy === 'staff' ? '员工发起' : '家属发起'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">记录人</div>
                        <div class="info-value">${comm.staffName || '-'}</div>
                    </div>
                </div>
            `
        });
    },

    async openForm(editId = null, residents) {
        let comm = null;
        let title = '记录家属沟通';
        
        if (editId) {
            comm = await apiService.getById('familyCommunications', editId);
            title = '编辑沟通记录';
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
                                    <option value="${r.id}" data-name="${r.name}" data-family="${r.primaryFamily?.name || ''}" data-relation="${r.primaryFamily?.relation || ''}" ${comm?.residentId === r.id ? 'selected' : ''}>${r.name}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">沟通类型 <span class="required">*</span></label>
                            <select class="form-select" id="formType" required>
                                <option value="">请选择</option>
                                ${ENUMS.COMMUNICATION_TYPE.map(t => `
                                    <option value="${t.value}" ${comm?.communicationType === t.value ? 'selected' : ''}>${t.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">家属姓名</label>
                            <input type="text" class="form-input" id="formFamilyName" value="${comm?.familyMember || ''}" placeholder="家属姓名">
                        </div>
                        <div>
                            <label class="form-label">与老人关系</label>
                            <input type="text" class="form-input" id="formFamilyRelation" value="${comm?.relation || ''}" placeholder="例如：儿子、女儿">
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">沟通日期 <span class="required">*</span></label>
                            <input type="date" class="form-input" id="formDate" value="${comm?.date || today()}" required>
                        </div>
                        <div>
                            <label class="form-label">沟通时间 <span class="required">*</span></label>
                            <input type="time" class="form-input" id="formTime" value="${comm?.time || ''}" required>
                        </div>
                        <div>
                            <label class="form-label">沟通方式 <span class="required">*</span></label>
                            <select class="form-select" id="formMethod" required>
                                ${ENUMS.COMMUNICATION_METHOD.map(m => `
                                    <option value="${m.value}" ${comm?.method === m.value ? 'selected' : ''}>${m.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">沟通主题 <span class="required">*</span></label>
                    <input type="text" class="form-input" id="formSubject" value="${comm?.subject || ''}" required placeholder="简要描述沟通主题">
                </div>

                <div class="form-group">
                    <label class="form-label">沟通内容 <span class="required">*</span></label>
                    <textarea class="form-textarea" id="formContent" required rows="6" placeholder="详细记录沟通内容...">${comm?.content || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">备注</label>
                    <textarea class="form-textarea" id="formNotes" placeholder="其他需要记录的信息...">${comm?.notes || ''}</textarea>
                </div>

                <div class="form-group">
                    <div style="display: flex; align-items: center; gap: var(--space-3);">
                        <input type="checkbox" id="formFollowUp" ${comm?.followUpRequired ? 'checked' : ''}>
                        <label for="formFollowUp" style="margin: 0; cursor: pointer;">需要后续跟进</label>
                    </div>
                </div>

                <div class="form-group" id="followUpSection" style="${comm?.followUpRequired ? '' : 'display: none;'}">
                    <div class="form-row">
                        <div>
                            <label class="form-label">跟进日期</label>
                            <input type="date" class="form-input" id="formFollowUpDate" value="${comm?.followUpDate || ''}">
                        </div>
                    </div>
                </div>
            `,
            footer: `
                <button class="btn btn-secondary" id="cancelBtn">取消</button>
                <button class="btn btn-primary" id="saveBtn">保存</button>
            `
        });

        const residentSelect = modal.overlay.querySelector('#formResident');
        residentSelect?.addEventListener('change', (e) => {
            const option = e.target.options[e.target.selectedIndex];
            if (option.dataset.family) {
                modal.overlay.querySelector('#formFamilyName').value = option.dataset.family;
                modal.overlay.querySelector('#formFamilyRelation').value = option.dataset.relation;
            }
        });

        const followUpCheckbox = modal.overlay.querySelector('#formFollowUp');
        followUpCheckbox?.addEventListener('change', (e) => {
            const section = modal.overlay.querySelector('#followUpSection');
            section.style.display = e.target.checked ? '' : 'none';
        });

        modal.overlay.querySelector('#cancelBtn')?.addEventListener('click', () => modal.close());
        
        modal.overlay.querySelector('#saveBtn')?.addEventListener('click', async () => {
            const residentSelect = document.getElementById('formResident');
            const residentId = residentSelect.value;
            const residentOption = residentSelect.options[residentSelect.selectedIndex];

            const data = {
                residentId,
                residentName: residentOption?.dataset.name || '',
                familyMember: document.getElementById('formFamilyName').value,
                relation: document.getElementById('formFamilyRelation').value,
                communicationType: document.getElementById('formType').value,
                subject: document.getElementById('formSubject').value,
                content: document.getElementById('formContent').value,
                method: document.getElementById('formMethod').value,
                date: document.getElementById('formDate').value,
                time: document.getElementById('formTime').value,
                initiatedBy: 'staff',
                staffName: stateService.get('currentUser')?.name,
                notes: document.getElementById('formNotes').value,
                followUpRequired: document.getElementById('formFollowUp').checked,
                followUpDate: document.getElementById('formFollowUpDate').value,
                status: 'completed'
            };

            if (!data.residentId || !data.communicationType || !data.subject || !data.content || !data.date || !data.time) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                if (editId) {
                    await apiService.update('familyCommunications', editId, data);
                    CommonComponents.showToast('成功', '沟通记录已更新', 'success');
                } else {
                    await apiService.create('familyCommunications', data);
                    CommonComponents.showToast('成功', '沟通记录已保存', 'success');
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

const PlanReview = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [reviews, residents] = await Promise.all([
                apiService.getAll('planReviews'),
                apiService.getAll('residents')
            ]);
            
            const pendingReviews = reviews.filter(r => ['pending', 'in_progress'].includes(r.status));
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>计划复核</h1>
                        <p>定期复核和更新老人照护计划</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newReviewBtn">
                            ${CommonComponents.getIcon('plus')} 新建复核
                        </button>
                    </div>
                </div>

                ${pendingReviews.length > 0 ? `
                    <div class="alert alert-warning" style="margin-bottom: var(--space-5);">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">有 ${pendingReviews.length} 个复核待处理</div>
                            <div class="alert-message">请及时完成照护计划的复核工作</div>
                        </div>
                    </div>
                ` : ''}
                
                <div class="card" style="padding: 0;">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>复核日期</th>
                                <th>老人</th>
                                <th>复核类型</th>
                                <th>计划版本</th>
                                <th>参与人员</th>
                                <th>状态</th>
                                <th>下次复核</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${reviews.length === 0 ? `
                                <tr>
                                    <td colspan="8" style="padding: var(--space-10); text-align: center;">
                                        <div class="empty-state">
                                            <div class="empty-title">暂无复核记录</div>
                                            <div class="empty-description">定期复核照护计划，确保护理质量</div>
                                        </div>
                                    </td>
                                </tr>
                            ` : reviews.map(r => `
                                <tr data-id="${r.id}">
                                    <td>${formatDate(r.reviewDate)}</td>
                                    <td style="font-weight: 600;">${r.residentName}</td>
                                    <td>${getEnumLabel('REVIEW_TYPE', r.reviewType)}</td>
                                    <td>v${r.carePlanVersion || '-'}</td>
                                    <td>
                                        <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                                            ${(r.participants || []).slice(0, 2).map(p => `<span class="tag">${p}</span>`).join('')}
                                            ${(r.participants || []).length > 2 ? `<span class="tag">+${r.participants.length - 2}</span>` : ''}
                                        </div>
                                    </td>
                                    <td>${CommonComponents.formatBadge(r.status, 'REVIEW_STATUS')}</td>
                                    <td>${r.nextReviewDate ? formatDate(r.nextReviewDate) : '-'}</td>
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
        document.getElementById('newReviewBtn')?.addEventListener('click', () => {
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
        const review = await apiService.getById('planReviews', id);
        if (!review) return;

        const modal = CommonComponents.openModal({
            title: `复核详情 - ${review.residentName}`,
            large: true,
            content: `
                <div class="alert alert-info">
                    ${CommonComponents.getIcon('clipboard')}
                    <div class="alert-content">
                        <div class="alert-title">${getEnumLabel('REVIEW_TYPE', review.reviewType)}</div>
                        <div class="alert-message">复核日期：${formatDate(review.reviewDate)} · 状态：${getEnumLabel('REVIEW_STATUS', review.status)}</div>
                    </div>
                </div>

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">参与人员</h4>
                <div style="display: flex; flex-wrap: wrap; gap: var(--space-2); margin-bottom: var(--space-5);">
                    ${(review.participants || []).map(p => `<span class="tag" style="padding: var(--space-2) var(--space-3);">${p}</span>`).join('')}
                </div>

                ${review.currentAssessment ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">当前评估</h4>
                    <div class="card" style="margin-bottom: var(--space-4);">
                        <div class="card-body">
                            <p style="color: var(--color-text);">${review.currentAssessment}</p>
                        </div>
                    </div>
                ` : ''}

                ${review.changesSinceLastReview ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">上次复核后的变化</h4>
                    <div class="card" style="margin-bottom: var(--space-4);">
                        <div class="card-body">
                            <p style="color: var(--color-text);">${review.changesSinceLastReview}</p>
                        </div>
                    </div>
                ` : ''}

                ${review.effectivenessEvaluation ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">照护计划效果评估</h4>
                    <div class="card" style="margin-bottom: var(--space-4);">
                        <div class="card-body">
                            <p style="color: var(--color-text);">${review.effectivenessEvaluation}</p>
                        </div>
                    </div>
                ` : ''}

                ${(review.proposedChanges?.length > 0) ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">建议变更</h4>
                    <div class="card" style="margin-bottom: var(--space-4);">
                        <div class="card-body">
                            <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                ${review.proposedChanges.map(c => `<li style="margin-bottom: var(--space-2);">${c}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                ` : ''}

                ${(review.decisions?.length > 0) ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">复核决议</h4>
                    <div class="card" style="margin-bottom: var(--space-4);">
                        <div class="card-body">
                            <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                ${review.decisions.map(d => `<li style="margin-bottom: var(--space-2);">${d}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                ` : ''}

                ${review.recommendations ? `
                    <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">建议</h4>
                    <div class="card">
                        <div class="card-body">
                            <p style="color: var(--color-text);">${review.recommendations}</p>
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">复核人</div>
                        <div class="info-value">${review.reviewedBy || '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">复核时间</div>
                        <div class="info-value">${review.reviewedAt ? formatDate(review.reviewedAt, 'YYYY-MM-DD HH:mm') : '-'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">下次复核日期</div>
                        <div class="info-value">${review.nextReviewDate ? formatDate(review.nextReviewDate) : '-'}</div>
                    </div>
                </div>
            `
        });
    },

    async openForm(editId = null, residents) {
        let review = null;
        let title = '新建计划复核';
        
        if (editId) {
            review = await apiService.getById('planReviews', editId);
            title = '编辑复核记录';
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
                                    <option value="${r.id}" data-name="${r.name}" ${review?.residentId === r.id ? 'selected' : ''}>${r.name}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">复核类型 <span class="required">*</span></label>
                            <select class="form-select" id="formType" required>
                                <option value="">请选择</option>
                                ${ENUMS.REVIEW_TYPE.map(t => `
                                    <option value="${t.value}" ${review?.reviewType === t.value ? 'selected' : ''}>${t.label}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="form-label">复核日期 <span class="required">*</span></label>
                            <input type="date" class="form-input" id="formDate" value="${review?.reviewDate || today()}" required>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">参与人员（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formParticipants" value="${(review?.participants || []).join(', ')}" placeholder="例如：李明, 王芳, 家属">
                </div>

                <div class="form-group">
                    <label class="form-label">当前状况评估</label>
                    <textarea class="form-textarea" id="formAssessment" placeholder="评估老人当前的身体和心理状况...">${review?.currentAssessment || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">上次复核后的变化</label>
                    <textarea class="form-textarea" id="formChanges" placeholder="记录自上次复核以来的变化...">${review?.changesSinceLastReview || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">照护计划效果评估</label>
                    <textarea class="form-textarea" id="formEffectiveness" placeholder="评估当前照护计划的执行效果...">${review?.effectivenessEvaluation || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">建议的变更（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formProposedChanges" value="${(review?.proposedChanges || []).join(', ')}" placeholder="例如：增加巡视频率, 调整康复计划">
                </div>

                <div class="form-group">
                    <label class="-form-label">复核决议（用逗号分隔）</label>
                    <input type="text" class="form-input" id="formDecisions" value="${(review?.decisions || []).join(', ')}" placeholder="例如：维持现有计划, 下次复核时间调整">
                </div>

                <div class="form-group">
                    <label class="form-label">建议</label>
                    <textarea class="form-textarea" id="formRecommendations" placeholder="其他建议和注意事项...">${review?.recommendations || ''}</textarea>
                </div>

                <div class="form-group">
                    <div class="form-row">
                        <div>
                            <label class="form-label">下次复核日期</label>
                            <input type="date" class="form-input" id="formNextDate" value="${review?.nextReviewDate || ''}">
                        </div>
                        <div>
                            <label class="form-label">状态</label>
                            <select class="form-select" id="formStatus">
                                ${ENUMS.REVIEW_STATUS.map(s => `
                                    <option value="${s.value}" ${review?.status === s.value ? 'selected' : ''}>${s.label}</option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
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
            const status = document.getElementById('formStatus').value;

            const data = {
                residentId,
                residentName: residentOption?.dataset.name || '',
                reviewType: document.getElementById('formType').value,
                reviewDate: document.getElementById('formDate').value,
                participants: document.getElementById('formParticipants').value.split(',').map(s => s.trim()).filter(s => s),
                currentAssessment: document.getElementById('formAssessment').value,
                changesSinceLastReview: document.getElementById('formChanges').value,
                effectivenessEvaluation: document.getElementById('formEffectiveness').value,
                proposedChanges: document.getElementById('formProposedChanges').value.split(',').map(s => s.trim()).filter(s => s),
                decisions: document.getElementById('formDecisions').value.split(',').map(s => s.trim()).filter(s => s),
                recommendations: document.getElementById('formRecommendations').value,
                nextReviewDate: document.getElementById('formNextDate').value,
                status,
                reviewedBy: status === 'completed' ? stateService.get('currentUser')?.name : '',
                reviewedAt: status === 'completed' ? now() : ''
            };

            if (!data.residentId || !data.reviewType || !data.reviewDate) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                if (editId) {
                    await apiService.update('planReviews', editId, data);
                    CommonComponents.showToast('成功', '复核记录已更新', 'success');
                } else {
                    await apiService.create('planReviews', data);
                    CommonComponents.showToast('成功', '复核记录已创建', 'success');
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
