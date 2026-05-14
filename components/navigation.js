const Navigation = {
    renderSidebar() {
        const user = stateService.get('currentUser');
        const currentPage = stateService.get('currentPage');
        
        const navItems = [
            { id: 'dashboard', label: '工作台', icon: 'home', section: 'main' },
            { id: 'residents', label: '老人档案', icon: 'users', section: 'main' },
            { id: 'riskAssessment', label: '风险评估', icon: 'alert', section: 'main' },
            { id: 'carePlan', label: '照护计划', icon: 'clipboard', section: 'main' },
            { id: 'dailyTasks', label: '护理任务', icon: 'list', section: 'workflow', badge: 5 },
            { id: 'incidents', label: '异常事件', icon: 'alert', section: 'workflow', badge: 2 },
            { id: 'medications', label: '用药提醒', icon: 'pill', section: 'workflow' },
            { id: 'familyCommunication', label: '家属沟通', icon: 'message', section: 'communication' },
            { id: 'planReview', label: '计划复核', icon: 'checkCircle', section: 'review' }
        ];
        
        const sections = {
            main: '核心业务',
            workflow: '日常工作',
            communication: '沟通管理',
            review: '质量控制'
        };
        
        let navHtml = '';
        let currentSection = '';
        
        navItems.forEach(item => {
            if (item.section !== currentSection) {
                if (currentSection !== '') {
                    navHtml += '</div>';
                }
                currentSection = item.section;
                navHtml += `<div class="nav-section"><div class="nav-section-title">${sections[item.section]}</div>`;
            }
            
            const isActive = currentPage === item.id;
            navHtml += `
                <div class="nav-item ${isActive ? 'active' : ''}" data-page="${item.id}">
                    <div class="nav-icon">${CommonComponents.getIcon(item.icon)}</div>
                    <span class="nav-label">${item.label}</span>
                    ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
                </div>
            `;
        });
        
        if (currentSection !== '') {
            navHtml += '</div>';
        }
        
        const roleLabel = getEnumLabel('USER_ROLES', user?.role || 'nurse');
        
        return `
            <aside class="sidebar" id="sidebar">
                <div class="sidebar-header">
                    <div class="logo">
                        <div class="logo-mark">颐</div>
                        <div>
                            <div class="logo-text">颐养通</div>
                            <div class="logo-subtext">照护管理系统</div>
                        </div>
                    </div>
                </div>
                <nav class="sidebar-nav" id="sidebarNav">
                    ${navHtml}
                </nav>
                <div class="sidebar-footer">
                    <div class="user-info">
                        <div class="user-avatar">${user?.avatar || '用'}</div>
                        <div class="user-details">
                            <div class="user-name">${user?.name || '用户'}</div>
                            <div class="user-role">${roleLabel}</div>
                        </div>
                    </div>
                </div>
            </aside>
        `;
    },

    bindSidebarEvents() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const page = item.dataset.page;
                stateService.set('currentPage', page);
                App.navigateTo(page);
            });
        });
    }
};
