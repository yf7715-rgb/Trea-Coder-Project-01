const Dashboard = {
    async render(container) {
        CommonComponents.showLoading(container);
        
        try {
            const [stats, activities] = await Promise.all([
                apiService.getStats(),
                apiService.getActivityFeed(8)
            ]);
            
            container.innerHTML = `
                <div class="page-header">
                    <div class="page-header-left">
                        <h1>工作台</h1>
                        <p>今天是 ${formatDate(new Date(), 'YYYY年MM月DD日')}，欢迎回来</p>
                    </div>
                    <div class="page-header-actions">
                        <button class="btn btn-primary" id="newTaskBtn">
                            ${CommonComponents.getIcon('plus')} 新建任务
                        </button>
                    </div>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">${stats.activeResidents}</div>
                        <div class="stat-label">在住老人</div>
                        <div class="stat-trend positive">
                            <span>↑</span> 较上月 +2
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.todayTasks}</div>
                        <div class="stat-label">今日任务</div>
                        <div class="stat-trend positive">
                            <span>✓</span> ${stats.todayTasks - stats.pendingTasks} 已完成
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.openIncidents}</div>
                        <div class="stat-label">待处理事件</div>
                        <div class="stat-trend ${stats.openIncidents > 0 ? 'negative' : 'positive'}">
                            <span>${stats.openIncidents > 0 ? '!' : '✓'}</span> ${stats.openIncidents > 0 ? '需要关注' : '全部正常'}
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.pendingReviews}</div>
                        <div class="stat-label">待复核计划</div>
                        <div class="stat-trend ${stats.pendingReviews > 0 ? 'negative' : 'positive'}">
                            <span>${stats.pendingReviews > 0 ? '⏳' : '✓'}</span> ${stats.pendingReviews > 0 ? '待处理' : '全部完成'}
                        </div>
                    </div>
                </div>
                
                <div class="quick-actions">
                    <div class="quick-action-card" data-action="new-incident">
                        <div class="quick-action-icon">
                            ${CommonComponents.getIcon('alert')}
                        </div>
                        <div class="quick-action-title">记录异常事件</div>
                        <div class="quick-action-desc">快速上报并跟踪处理</div>
                    </div>
                    <div class="quick-action-card" data-action="new-communication">
                        <div class="quick-action-icon">
                            ${CommonComponents.getIcon('message')}
                        </div>
                        <div class="quick-action-title">家属沟通</div>
                        <div class="quick-action-desc">记录与家属的沟通内容</div>
                    </div>
                    <div class="quick-action-card" data-action="new-assessment">
                        <div class="quick-action-icon">
                            ${CommonComponents.getIcon('clipboard')}
                        </div>
                        <div class="quick-action-title">风险评估</div>
                        <div class="quick-action-desc">进行老人风险评估</div>
                    </div>
                    <div class="quick-action-card" data-action="view-residents">
                        <div class="quick-action-icon">
                            ${CommonComponents.getIcon('users')}
                        </div>
                        <div class="quick-action-title">老人档案</div>
                        <div class="quick-action-desc">查看和管理老人信息</div>
                    </div>
                </div>
                
                <div class="detail-page">
                    <div class="detail-main">
                        <div class="card">
                            <div class="card-header">
                                <div class="card-title">最近动态</div>
                            </div>
                            <div class="card-body">
                                <div class="activity-feed">
                                    ${activities.length === 0 ? `
                                        <div class="text-center" style="padding: var(--space-6); color: var(--color-text-muted);">
                                            暂无动态
                                        </div>
                                    ` : activities.map(activity => `
                                        <div class="activity-item">
                                            <div class="activity-time">${relativeTime(activity.time)}</div>
                                            <div class="activity-content">
                                                <div class="activity-title">${activity.title}</div>
                                                <div class="activity-subtitle">${activity.subtitle}</div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="detail-sidebar">
                        <div class="card">
                            <div class="card-header">
                                <div class="card-title">今日提醒</div>
                            </div>
                            <div class="card-body">
                                <div class="timeline">
                                    <div class="timeline-item success">
                                        <div class="timeline-date">08:00</div>
                                        <div class="timeline-title">晨间护理</div>
                                        <div class="timeline-content">王德明、周美玲</div>
                                    </div>
                                    <div class="timeline-item success">
                                        <div class="timeline-date">09:00</div>
                                        <div class="timeline-title">服药时间</div>
                                        <div class="timeline-content">张桂英、王德明、周美玲</div>
                                    </div>
                                    <div class="timeline-item">
                                        <div class="timeline-date">11:30</div>
                                        <div class="timeline-title">午餐喂食</div>
                                        <div class="timeline-content">周美玲</div>
                                    </div>
                                    <div class="timeline-item warning">
                                        <div class="timeline-date">14:00</div>
                                        <div class="timeline-title">康复训练</div>
                                        <div class="timeline-content">吴志强、刘秀兰</div>
                                    </div>
                                    <div class="timeline-item">
                                        <div class="timeline-date">15:00</div>
                                        <div class="timeline-title">计划复核会议</div>
                                        <div class="timeline-content">刘秀兰照护计划</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            this.bindEvents();
            
        } catch (error) {
            CommonComponents.showErrorState(container, '加载失败', error.message, () => this.render(container));
        }
    },

    bindEvents() {
        document.getElementById('newTaskBtn')?.addEventListener('click', () => {
            App.navigateTo('dailyTasks');
        });

        document.querySelectorAll('.quick-action-card').forEach(card => {
            card.addEventListener('click', () => {
                const action = card.dataset.action;
                switch (action) {
                    case 'new-incident':
                        App.navigateTo('incidents');
                        break;
                    case 'new-communication':
                        App.navigateTo('familyCommunication');
                        break;
                    case 'new-assessment':
                        App.navigateTo('riskAssessment');
                        break;
                    case 'view-residents':
                        App.navigateTo('residents');
                        break;
                }
            });
        });
    }
};
