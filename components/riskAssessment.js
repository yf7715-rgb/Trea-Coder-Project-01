const RiskAssessment = {
    currentFilter: { residentId: '', level: '' },
    
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [assessments, residents] = await Promise.all([
                apiService.getAll('riskAssessments'),
                apiService.getAll('residents')
            ]);
            
            this.renderList(container, assessments, residents);
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    renderList(container, assessments, residents) {
        container.innerHTML = `
            <div class="page-header">
                <div class="page-header-left">
                    <h1>风险评估</h1>
                    <p>评估和管理老人的各项风险等级</p>
                </div>
                <div class="page-header-actions">
                    <button class="btn btn-primary" id="newAssessmentBtn">
                        ${CommonComponents.getIcon('plus')} 新建评估
                    </button>
                </div>
            </div>
            
            <div class="filter-bar">
                <div class="filter-item">
                    <span class="filter-label">老人</span>
                    <select class="select" id="filterResident">
                        <option value="">全部老人</option>
                        ${residents.map(r => `
                            <option value="${r.id}" ${this.currentFilter.residentId === r.id ? 'selected' : ''}>${r.name}</option>
                        `).join('')}
                    </select>
                </div>
                <div class="filter-item">
                    <span class="filter-label">风险等级</span>
                    <select class="select" id="filterLevel">
                        <option value="">全部等级</option>
                        ${ENUMS.RISK_LEVEL.map(l => `
                            <option value="${l.value}" ${this.currentFilter.level === l.value ? 'selected' : ''}>${l.label}</option>
                        `).join('')}
                    </select>
                </div>
                <div class="filter-item" style="margin-left: auto;">
                    <span class="filter-label">共 ${assessments.length} 份评估</span>
                </div>
            </div>
            
            <div class="card" style="padding: 0;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>老人</th>
                            <th>评估日期</th>
                            <th>综合风险</th>
                            <th>跌倒风险</th>
                            <th>压疮风险</th>
                            <th>噎食风险</th>
                            <th>评估人</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${assessments.length === 0 ? `
                            <tr>
                                <td colspan="8" style="padding: var(--space-10); text-align: center;">
                                    <div class="empty-state">
                                        <div class="empty-title">暂无风险评估</div>
                                        <div class="empty-description">为老人进行风险评估，制定相应的预防措施</div>
                                    </div>
                                </td>
                            </tr>
                        ` : assessments.map(a => `
                            <tr data-id="${a.id}">
                                <td style="font-weight: 600;">${a.residentName}</td>
                                <td>${formatDate(a.assessmentDate)}</td>
                                <td>${CommonComponents.formatBadge(a.overallRisk.level, 'RISK_LEVEL')}</td>
                                <td>${CommonComponents.formatBadge(a.fallRisk.level, 'RISK_LEVEL')}</td>
                                <td>${CommonComponents.formatBadge(a.pressureSoreRisk.level, 'RISK_LEVEL')}</td>
                                <td>${CommonComponents.formatBadge(a.chokingRisk.level, 'RISK_LEVEL')}</td>
                                <td>${a.assessor || '-'}</td>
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

        this.bindEvents(residents);
    },

    bindEvents(residents) {
        document.getElementById('newAssessmentBtn')?.addEventListener('click', () => {
            this.openForm(null, residents);
        });

        document.getElementById('filterResident')?.addEventListener('change', (e) => {
            this.currentFilter.residentId = e.target.value;
            this.refresh();
        });

        document.getElementById('filterLevel')?.addEventListener('change', (e) => {
            this.currentFilter.level = e.target.value;
            this.refresh();
        });

        document.querySelectorAll('.data-table tbody tr').forEach(row => {
            const id = row.dataset.id;
            row.querySelectorAll('.action-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    if (action === 'view') this.viewDetail(id);
                    else if (action === 'edit') this.openForm(id, residents);
                    else if (action === 'delete') this.delete(id);
                });
            });
        });
    },

    async refresh() {
        const container = document.getElementById('contentArea');
        await this.render(container);
    },

    async viewDetail(id) {
        const assessment = await apiService.getById('riskAssessments', id);
        if (!assessment) return;

        const modal = CommonComponents.openModal({
            title: `风险评估详情 - ${assessment.residentName}`,
            large: true,
            content: `
                <div class="risk-score ${assessment.overallRisk.level}">
                    <div class="risk-score-value">${assessment.overallRisk.level === 'high' ? '高' : assessment.overallRisk.level === 'medium' ? '中' : '低'}</div>
                    <div class="risk-score-info">
                        <div class="risk-score-level">综合风险等级</div>
                        <div class="risk-score-desc">${assessment.overallRisk.summary}</div>
                    </div>
                </div>

                <div class="divider"></div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">跌倒风险</h4>
                <div class="card" style="margin-bottom: var(--space-4);">
                    <div class="card-body">
                        <div class="info-grid">
                            <div class="info-item">
                                <div class="info-label">风险等级</div>
                                <div class="info-value">${CommonComponents.formatBadge(assessment.fallRisk.level, 'RISK_LEVEL')}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">评分</div>
                                <div class="info-value">${assessment.fallRisk.score} 分</div>
                            </div>
                        </div>
                        ${assessment.fallRisk.factors?.length > 0 ? `
                            <div class="mt-4">
                                <div class="info-label" style="margin-bottom: var(--space-2);">风险因素</div>
                                <div style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                                    ${assessment.fallRisk.factors.map(f => `<span class="tag">${f}</span>`).join('')}
                                </div>
                            </div>
                        ` : ''}
                        ${assessment.fallRisk.preventionMeasures?.length > 0 ? `
                            <div class="mt-4">
                                <div class="info-label" style="margin-bottom: var(--space-2);">预防措施</div>
                                <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                    ${assessment.fallRisk.preventionMeasures.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">压疮风险</h4>
                <div class="card" style="margin-bottom: var(--space-4);">
                    <div class="card-body">
                        <div class="info-grid">
                            <div class="info-item">
                                <div class="info-label">风险等级</div>
                                <div class="info-value">${CommonComponents.formatBadge(assessment.pressureSoreRisk.level, 'RISK_LEVEL')}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">评分</div>
                                <div class="info-value">${assessment.pressureSoreRisk.score} 分</div>
                            </div>
                        </div>
                        ${assessment.pressureSoreRisk.preventionMeasures?.length > 0 ? `
                            <div class="mt-4">
                                <div class="info-label" style="margin-bottom: var(--space-2);">预防措施</div>
                                <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                    ${assessment.pressureSoreRisk.preventionMeasures.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">噎食风险</h4>
                <div class="card" style="margin-bottom: var(--space-4);">
                    <div class="card-body">
                        <div class="info-grid">
                            <div class="info-item">
                                <div class="info-label">风险等级</div>
                                <div class="info-value">${CommonComponents.formatBadge(assessment.chokingRisk.level, 'RISK_LEVEL')}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">评分</div>
                                <div class="info-value">${assessment.chokingRisk.score} 分</div>
                            </div>
                        </div>
                        ${assessment.chokingRisk.preventionMeasures?.length > 0 ? `
                            <div class="mt-4">
                                <div class="info-label" style="margin-bottom: var(--space-2);">预防措施</div>
                                <ul style="margin-left: var(--space-5); color: var(--color-text);">
                                    ${assessment.chokingRisk.preventionMeasures.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">认知障碍</h4>
                <div class="card">
                    <div class="card-body">
                        <div class="info-grid">
                            <div class="info-item">
                                <div class="info-label">风险等级</div>
                                <div class="info-value">${CommonComponents.formatBadge(assessment.cognitiveImpairment.level, 'RISK_LEVEL')}</div>
                            </div>
                            <div class="info-item">
                                <div class="info-label">MMSE评分</div>
                                <div class="info-value">${assessment.cognitiveImpairment.mmseScore || '-'} 分</div>
                            </div>
                        </div>
                    </div>
                </div>

                ${assessment.recommendations ? `
                    <div class="divider"></div>
                    <div class="alert alert-info">
                        ${CommonComponents.getIcon('clipboard')}
                        <div class="alert-content">
                            <div class="alert-title">评估建议</div>
                            <div class="alert-message">${assessment.recommendations}</div>
                        </div>
                    </div>
                ` : ''}

                <div class="divider"></div>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">评估日期</div>
                        <div class="info-value">${formatDate(assessment.assessmentDate)}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">评估人</div>
                        <div class="info-value">${assessment.assessor || '-'}</div>
                    </div>
                </div>
            `
        });
    },

    async openForm(editId = null, residents) {
        let assessment = null;
        let title = '新建风险评估';
        
        if (editId) {
            assessment = await apiService.getById('riskAssessments', editId);
            title = '编辑风险评估';
        }

        const modal = CommonComponents.openModal({
            title,
            large: true,
            content: this.getFormHtml(assessment, residents),
            footer: `
                <button class="btn btn-secondary" id="cancelBtn">取消</button>
                <button class="btn btn-primary" id="saveBtn">保存</button>
            `
        });

        this.bindFormEvents(modal, editId);
    },

    getFormHtml(assessment, residents) {
        const selectedResident = assessment?.residentId || '';
        
        return `
            <div class="form-group">
                <div class="form-row">
                    <div>
                        <label class="form-label">选择老人 <span class="required">*</span></label>
                        <select class="form-select" id="formResident" required>
                            <option value="">请选择</option>
                            ${residents.map(r => `
                                <option value="${r.id}" data-name="${r.name}" ${selectedResident === r.id ? 'selected' : ''}>${r.name}</option>
                            `).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="form-label">评估日期 <span class="required">*</span></label>
                        <input type="date" class="form-input" id="formDate" value="${assessment?.assessmentDate || today()}" required>
                    </div>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">评估人</label>
                <input type="text" class="form-input" id="formAssessor" value="${assessment?.assessor || stateService.get('currentUser')?.name || ''}">
            </div>

            <div class="divider"></div>

            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">跌倒风险评估</h4>
            <div class="risk-question">
                <div class="risk-question-title">跌倒风险等级</div>
                <div class="risk-options">
                    ${ENUMS.RISK_LEVEL.map(l => `
                        <div class="risk-option ${assessment?.fallRisk?.level === l.value ? 'selected' : ''}" data-type="fallRisk" data-value="${l.value}">
                            ${l.label}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">跌倒风险评分</label>
                <input type="number" class="form-input" id="formFallScore" value="${assessment?.fallRisk?.score || 0}">
            </div>

            <div class="form-group">
                <label class="form-label">跌倒风险因素（用逗号分隔）</label>
                <input type="text" class="form-input" id="formFallFactors" value="${assessment?.fallRisk?.factors?.join(', ') || ''}" placeholder="例如：步态不稳, 视力下降, 药物影响">
            </div>

            <div class="form-group">
                <label class="form-label">跌倒预防措施（用逗号分隔）</label>
                <input type="text" class="form-input" id="formFallMeasures" value="${assessment?.fallRisk?.preventionMeasures?.join(', ') || ''}" placeholder="例如：床边护栏, 防滑鞋, 定时巡视">
            </div>

            <div class="divider"></div>

            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">压疮风险评估</h4>
            <div class="risk-question">
                <div class="risk-question-title">压疮风险等级</div>
                <div class="risk-options">
                    ${ENUMS.RISK_LEVEL.map(l => `
                        <div class="risk-option ${assessment?.pressureSoreRisk?.level === l.value ? 'selected' : ''}" data-type="pressureSoreRisk" data-value="${l.value}">
                            ${l.label}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">压疮风险评分（Braden评分）</label>
                <input type="number" class="form-input" id="formPressureScore" value="${assessment?.pressureSoreRisk?.score || 0}">
            </div>

            <div class="form-group">
                <label class="form-label">压疮预防措施（用逗号分隔）</label>
                <input type="text" class="form-input" id="formPressureMeasures" value="${assessment?.pressureSoreRisk?.preventionMeasures?.join(', ') || ''}" placeholder="例如：定时翻身, 气垫床, 营养支持">
            </div>

            <div class="divider"></div>

            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">噎食风险评估</h4>
            <div class="risk-question">
                <div class="risk-question-title">噎食风险等级</div>
                <div class="risk-options">
                    ${ENUMS.RISK_LEVEL.map(l => `
                        <div class="risk-option ${assessment?.chokingRisk?.level === l.value ? 'selected' : ''}" data-type="chokingRisk" data-value="${l.value}">
                            ${l.label}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">噎食风险评分</label>
                <input type="number" class="form-input" id="formChokingScore" value="${assessment?.chokingRisk?.score || 0}">
            </div>

            <div class="form-group">
                <label class="form-label">噎食预防措施（用逗号分隔）</label>
                <input type="text" class="form-input" id="formChokingMeasures" value="${assessment?.chokingRisk?.preventionMeasures?.join(', ') || ''}" placeholder="例如：食物细软, 缓慢喂食, 进食时监护">
            </div>

            <div class="divider"></div>

            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">认知障碍评估</h4>
            <div class="risk-question">
                <div class="risk-question-title">认知障碍程度</div>
                <div class="risk-options">
                    ${[{value: 'none', label: '无'}, ...ENUMS.RISK_LEVEL].map(l => `
                        <div class="risk-option ${assessment?.cognitiveImpairment?.level === l.value ? 'selected' : ''}" data-type="cognitive" data-value="${l.value}">
                            ${l.label}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">MMSE评分（简易智力状态检查）</label>
                <input type="number" class="form-input" id="formMmseScore" value="${assessment?.cognitiveImpairment?.mmseScore || ''}" placeholder="0-30分">
            </div>

            <div class="divider"></div>

            <h4 style="font-family: var(--font-display); margin-bottom: var(--space-3);">综合评估</h4>
            <div class="risk-question">
                <div class="risk-question-title">综合风险等级</div>
                <div class="risk-options">
                    ${ENUMS.RISK_LEVEL.map(l => `
                        <div class="risk-option ${assessment?.overallRisk?.level === l.value ? 'selected' : ''}" data-type="overall" data-value="${l.value}">
                            ${l.label}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">综合评估摘要</label>
                <textarea class="form-textarea" id="formSummary" placeholder="简要描述老人的整体风险状况...">${assessment?.overallRisk?.summary || ''}</textarea>
            </div>

            <div class="form-group">
                <label class="form-label">建议与措施</label>
                <textarea class="form-textarea" id="formRecommendations" placeholder="根据评估结果提出的具体建议...">${assessment?.recommendations || ''}</textarea>
            </div>
        `;
    },

    bindFormEvents(modal, editId) {
        modal.overlay.querySelectorAll('.risk-option').forEach(option => {
            option.addEventListener('click', () => {
                const type = option.dataset.type;
                const value = option.dataset.value;
                modal.overlay.querySelectorAll(`.risk-option[data-type="${type}"]`).forEach(o => o.classList.remove('selected'));
                option.classList.add('selected');
            });
        });

        modal.overlay.querySelector('#cancelBtn')?.addEventListener('click', () => modal.close());
        
        modal.overlay.querySelector('#saveBtn')?.addEventListener('click', async () => {
            const residentSelect = document.getElementById('formResident');
            const residentId = residentSelect.value;
            const residentOption = residentSelect.options[residentSelect.selectedIndex];
            const residentName = residentOption?.dataset.name || '';

            const getSelectedValue = (type) => {
                const el = modal.overlay.querySelector(`.risk-option[data-type="${type}"].selected`);
                return el?.dataset.value || 'low';
            };

            const data = {
                residentId,
                residentName,
                assessmentDate: document.getElementById('formDate').value,
                assessor: document.getElementById('formAssessor').value,
                assessorRole: stateService.getCurrentUserRole(),
                fallRisk: {
                    level: getSelectedValue('fallRisk'),
                    score: parseInt(document.getElementById('formFallScore').value) || 0,
                    factors: document.getElementById('formFallFactors').value.split(',').map(s => s.trim()).filter(s => s),
                    preventionMeasures: document.getElementById('formFallMeasures').value.split(',').map(s => s.trim()).filter(s => s)
                },
                pressureSoreRisk: {
                    level: getSelectedValue('pressureSoreRisk'),
                    score: parseInt(document.getElementById('formPressureScore').value) || 0,
                    factors: [],
                    preventionMeasures: document.getElementById('formPressureMeasures').value.split(',').map(s => s.trim()).filter(s => s)
                },
                chokingRisk: {
                    level: getSelectedValue('chokingRisk'),
                    score: parseInt(document.getElementById('formChokingScore').value) || 0,
                    factors: [],
                    preventionMeasures: document.getElementById('formChokingMeasures').value.split(',').map(s => s.trim()).filter(s => s)
                },
                cognitiveImpairment: {
                    level: getSelectedValue('cognitive'),
                    mmseScore: parseInt(document.getElementById('formMmseScore').value) || 0,
                    factors: []
                },
                overallRisk: {
                    level: getSelectedValue('overall'),
                    summary: document.getElementById('formSummary').value
                },
                recommendations: document.getElementById('formRecommendations').value,
                status: 'active'
            };

            if (!data.residentId || !data.assessmentDate) {
                CommonComponents.showToast('错误', '请填写必填项', 'error');
                return;
            }

            try {
                if (editId) {
                    await apiService.update('riskAssessments', editId, data);
                    CommonComponents.showToast('成功', '风险评估已更新', 'success');
                } else {
                    await apiService.create('riskAssessments', data);
                    CommonComponents.showToast('成功', '风险评估已创建', 'success');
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
            '确定要删除这份风险评估吗？',
            async () => {
                try {
                    await apiService.delete('riskAssessments', id);
                    CommonComponents.showToast('成功', '评估已删除', 'success');
                    this.refresh();
                } catch (error) {
                    CommonComponents.showToast('错误', '删除失败：' + error.message, 'error');
                }
            }
        );
    }
};
