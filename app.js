const App = {
    currentPage: 'dashboard',
    modules: {},

    async init() {
        initializeMockData();
        
        await this.delay(800);
        
        this.hideLoadingScreen();
        this.renderLayout();
        
        await this.navigateTo('dashboard');
    },

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
            setTimeout(() => loadingScreen.remove(), 500);
        }
    },

    renderLayout() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="main-layout">
                ${Navigation.renderSidebar()}
                <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
                <main class="main-content">
                    <header class="topbar">
                        <div style="display: flex; align-items: center; gap: var(--space-3);">
                            <button class="btn btn-ghost btn-icon sidebar-toggle" title="菜单">
                                ${CommonComponents.getIcon('menu')}
                            </button>
                            <div>
                                <div class="page-title" id="pageTitle">工作台</div>
                                <div class="page-subtitle" id="pageSubtitle">养老机构照护管理系统</div>
                            </div>
                        </div>
                        <div class="topbar-actions">
                            <button class="btn btn-ghost btn-icon" title="通知">
                                ${CommonComponents.getIcon('alert')}
                            </button>
                        </div>
                    </header>
                    <div class="content-area" id="contentArea">
                    </div>
                </main>
            </div>
        `;

        Navigation.bindSidebarEvents();
        this.bindSidebarToggle();
    },

    bindSidebarToggle() {
        const toggleBtn = document.querySelector('.sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        const backdrop = document.getElementById('sidebarBackdrop');
        
        const openSidebar = () => {
            sidebar?.classList.add('open');
            backdrop?.classList.add('open');
        };
        
        const closeSidebar = () => {
            sidebar?.classList.remove('open');
            backdrop?.classList.remove('open');
        };
        
        const toggleSidebar = () => {
            if (sidebar?.classList.contains('open')) {
                closeSidebar();
            } else {
                openSidebar();
            }
        };
        
        toggleBtn?.addEventListener('click', toggleSidebar);
        backdrop?.addEventListener('click', closeSidebar);

        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', closeSidebar);
        });
    },

    async navigateTo(pageName) {
        const contentArea = document.getElementById('contentArea');
        this.currentPage = pageName;
        stateService.set('currentPage', pageName);
        
        this.updatePageTitle(pageName);
        this.updateSidebarActive(pageName);
        
        switch (pageName) {
            case 'dashboard':
                await Dashboard.render(contentArea);
                break;
            case 'residents':
                await Residents.render(contentArea);
                break;
            case 'residentDetail':
                await Residents.renderDetail(contentArea);
                break;
            case 'riskAssessment':
                await RiskAssessment.render(contentArea);
                break;
            case 'carePlan':
                await CarePlan.render(contentArea);
                break;
            case 'dailyTasks':
                await DailyTasks.render(contentArea);
                break;
            case 'incidents':
                await Incidents.render(contentArea);
                break;
            case 'medications':
                await Medications.render(contentArea);
                break;
            case 'familyCommunication':
                await FamilyCommunication.render(contentArea);
                break;
            case 'planReview':
                await PlanReview.render(contentArea);
                break;
            default:
                await Dashboard.render(contentArea);
        }
    },

    updatePageTitle(pageName) {
        const titles = {
            dashboard: { title: '工作台', subtitle: '养老机构照护管理系统' },
            residents: { title: '老人档案', subtitle: '管理所有入住老人的基本信息' },
            residentDetail: { title: '老人详情', subtitle: '查看和管理老人详细信息' },
            riskAssessment: { title: '风险评估', subtitle: '评估和管理老人的各项风险等级' },
            carePlan: { title: '照护计划', subtitle: '制定和管理个性化照护方案' },
            dailyTasks: { title: '护理任务', subtitle: '管理每日护理任务执行情况' },
            incidents: { title: '异常事件', subtitle: '记录和管理各类异常事件' },
            medications: { title: '用药提醒', subtitle: '管理老人用药计划和执行记录' },
            familyCommunication: { title: '家属沟通', subtitle: '记录与家属的所有沟通内容' },
            planReview: { title: '计划复核', subtitle: '定期复核和更新老人照护计划' }
        };

        const pageInfo = titles[pageName] || titles.dashboard;
        document.getElementById('pageTitle').textContent = pageInfo.title;
        document.getElementById('pageSubtitle').textContent = pageInfo.subtitle;
    },

    updateSidebarActive(pageName) {
        document.querySelectorAll('.nav-item').forEach(item => {
            const itemPage = item.dataset.page;
            if (itemPage === pageName || 
                (pageName === 'residentDetail' && itemPage === 'residents')) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
