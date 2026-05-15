const API_BASE = '/api';
let currentPage = 'dashboard';
let currentData = {};
let filterState = {
    studentRoute: '',
    attendanceRoute: '',
    attendanceDate: new Date().toISOString().split('T')[0]
};

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    renderPage();
});

function initNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentPage = btn.dataset.page;
            renderPage();
        });
    });
}

async function renderPage() {
    const main = document.getElementById('main-content');
    
    switch(currentPage) {
        case 'dashboard':
            await renderDashboard(main);
            break;
        case 'routes':
            await renderRoutes(main);
            break;
        case 'students':
            await renderStudents(main);
            break;
        case 'attendance':
            await renderAttendance(main);
            break;
        case 'leaves':
            await renderLeaves(main);
            break;
        case 'notifications':
            await renderNotifications(main);
            break;
    }
}

async function fetchData(endpoint) {
    try {
        const res = await fetch(API_BASE + endpoint);
        return await res.json();
    } catch (e) {
        showToast('加载数据失败', 'error');
        return null;
    }
}

async function postData(endpoint, data) {
    try {
        const res = await fetch(API_BASE + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (e) {
        showToast('操作失败', 'error');
        return null;
    }
}

async function putData(endpoint, data) {
    try {
        const res = await fetch(API_BASE + endpoint, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (e) {
        showToast('操作失败', 'error');
        return null;
    }
}

async function deleteData(endpoint) {
    try {
        const res = await fetch(API_BASE + endpoint, { method: 'DELETE' });
        return await res.json();
    } catch (e) {
        showToast('操作失败', 'error');
        return null;
    }
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function openModal(title, content) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = content;
    document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

async function renderDashboard(container) {
    const [routes, students, shifts, alerts, notifications] = await Promise.all([
        fetchData('/routes'),
        fetchData('/students'),
        fetchData('/shifts'),
        fetchData('/alerts'),
        fetchData('/notifications')
    ]);

    const today = new Date().toISOString().split('T')[0];
    const todayShifts = shifts?.filter(s => s.date === today) || [];
    const unreadCount = notifications?.filter(n => !n.read).length || 0;

    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">📊 运行概览</h2>
        </div>
        
        ${alerts && alerts.length > 0 ? `
            <div class="alert-banner">
                <span class="alert-icon">⚠️</span>
                <div class="alert-content">
                    <div class="alert-title">异常提醒：${alerts.length} 名学生未正常签到</div>
                    <div class="alert-desc">请点击签到点名页面确认学生状态</div>
                </div>
            </div>
        ` : ''}
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon blue">🚌</div>
                <div class="stat-info">
                    <h3>${routes?.length || 0}</h3>
                    <p>运行线路</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon green">👨‍🎓</div>
                <div class="stat-info">
                    <h3>${students?.length || 0}</h3>
                    <p>学生总数</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange">🔄</div>
                <div class="stat-info">
                    <h3>${todayShifts.length}</h3>
                    <p>今日班次</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon red">🔔</div>
                <div class="stat-info">
                    <h3>${unreadCount}</h3>
                    <p>未读通知</p>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">今日班次</h3>
            </div>
            <div class="card-body">
                ${todayShifts.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-state-icon">📅</div>
                        <h3>暂无今日班次</h3>
                        <p>请前往线路管理添加班次</p>
                    </div>
                ` : `
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>线路</th>
                                    <th>类型</th>
                                    <th>时间</th>
                                    <th>状态</th>
                                    <th>操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${todayShifts.map(shift => {
                                    const route = routes?.find(r => r.id === shift.routeId);
                                    return `
                                        <tr>
                                            <td>${route?.name || '未知'}</td>
                                            <td><span class="badge ${shift.type === 'morning' ? 'badge-info' : 'badge-warning'}">${shift.type === 'morning' ? '早班' : '晚班'}</span></td>
                                            <td>${shift.startTime}</td>
                                            <td><span class="badge status-${shift.status}">${getStatusText(shift.status)}</span></td>
                                            <td><button class="btn btn-sm btn-primary" onclick="goToAttendance('${shift.id}')">点名</button></td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `}
            </div>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">最近通知</h3>
            </div>
            <div class="card-body">
                ${notifications && notifications.length > 0 ? notifications.slice(0, 5).map(n => `
                    <div class="notification-item ${!n.read ? 'unread' : ''}">
                        <div class="notification-icon ${n.type}">${getNotificationIcon(n.type)}</div>
                        <div class="notification-content">
                            <div class="notification-text">${n.message}</div>
                            <div class="notification-time">${formatTime(n.time)}</div>
                        </div>
                    </div>
                `).join('') : `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔕</div>
                        <h3>暂无通知</h3>
                    </div>
                `}
            </div>
        </div>
    `;
}

function getStatusText(status) {
    const map = { pending: '待开始', in_progress: '进行中', completed: '已完成' };
    return map[status] || status;
}

function getNotificationIcon(type) {
    const map = { board: '✅', leave: '🚪', absent: '❌', arrival: '📍' };
    return map[type] || '📢';
}

function formatTime(timeStr) {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return date.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function goToAttendance(shiftId) {
    currentData.selectedShift = shiftId;
    document.querySelector('[data-page="attendance"]').click();
}

async function renderRoutes(container) {
    const routes = await fetchData('/routes');
    const shifts = await fetchData('/shifts');
    
    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">🚌 线路管理</h2>
            <button class="btn btn-primary" onclick="openRouteModal()">+ 新增线路</button>
        </div>
        
        ${!routes || routes.length === 0 ? `
            <div class="empty-state">
                <div class="empty-state-icon">🚌</div>
                <h3>暂无线路</h3>
                <p>点击上方按钮添加第一条线路</p>
            </div>
        ` : `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>线路名称</th>
                            <th>站点数</th>
                            <th>司机</th>
                            <th>随车老师</th>
                            <th>班次数量</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${routes.map(route => {
                            const routeShifts = shifts?.filter(s => s.routeId === route.id).length || 0;
                            return `
                                <tr>
                                    <td><strong>${route.name}</strong></td>
                                    <td>${route.stops?.length || 0} 站</td>
                                    <td>${route.driverName || '-'}</td>
                                    <td>${route.teacherName || '-'}</td>
                                    <td>${routeShifts} 班</td>
                                    <td>
                                        <button class="btn btn-sm btn-secondary" onclick="viewRoute('${route.id}')">详情</button>
                                        <button class="btn btn-sm btn-primary" onclick="openRouteModal('${route.id}')">编辑</button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteRoute('${route.id}')">删除</button>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `}
    `;
    
    currentData.routes = routes;
    currentData.shifts = shifts;
}

async function openRouteModal(routeId = null) {
    const route = routeId ? currentData.routes?.find(r => r.id === routeId) : null;
    
    openModal(route ? '编辑线路' : '新增线路', `
        <form id="routeForm">
            <div class="form-group">
                <label class="form-label">线路名称</label>
                <input type="text" class="form-input" name="name" value="${route?.name || ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">司机姓名</label>
                    <input type="text" class="form-input" name="driverName" value="${route?.driverName || ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">随车老师</label>
                    <input type="text" class="form-input" name="teacherName" value="${route?.teacherName || ''}">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">途经站点（每行一个）</label>
                <textarea class="form-textarea" name="stops" required>${route?.stops?.join('\n') || ''}</textarea>
            </div>
            <div class="form-group">
                <label class="form-label">线路描述</label>
                <textarea class="form-textarea" name="description">${route?.description || ''}</textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">保存</button>
            </div>
        </form>
    `);
    
    document.getElementById('routeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            driverName: formData.get('driverName'),
            teacherName: formData.get('teacherName'),
            stops: formData.get('stops').split('\n').filter(s => s.trim()),
            description: formData.get('description')
        };
        
        if (route) {
            await putData(`/routes/${routeId}`, data);
            showToast('线路已更新', 'success');
        } else {
            await postData('/routes', data);
            showToast('线路已添加', 'success');
        }
        
        closeModal();
        renderPage();
    });
}

async function viewRoute(routeId) {
    const route = currentData.routes?.find(r => r.id === routeId);
    const students = await fetchData(`/students?routeId=${routeId}`);
    const routeShifts = currentData.shifts?.filter(s => s.routeId === routeId) || [];
    
    openModal(route.name, `
        <div class="route-detail">
            <div class="route-info">
                <h3>线路信息</h3>
                <p style="color: #718096; margin-bottom: 1rem;">${route.description || '暂无描述'}</p>
                <div class="form-row">
                    <div>
                        <strong>司机：</strong>${route.driverName || '-'}
                    </div>
                    <div>
                        <strong>老师：</strong>${route.teacherName || '-'}
                    </div>
                </div>
                <h4 style="margin-top: 1.5rem;">途经站点</h4>
                <ul class="route-stops">
                    ${route.stops?.map(stop => `<li class="route-stop">${stop}</li>`).join('') || ''}
                </ul>
            </div>
            <div>
                <h3>线路学生 (${students?.length || 0}人)</h3>
                ${!students || students.length === 0 ? `
                    <p style="color: #718096;">暂无学生</p>
                ` : `
                    <div style="max-height: 300px; overflow-y: auto;">
                        ${students.map(s => `
                            <div style="padding: 0.5rem 0; border-bottom: 1px solid #e2e8f0;">
                                <div style="font-weight: 500;">${s.name}</div>
                                <div style="font-size: 0.85rem; color: #718096;">${s.grade} ${s.className} · ${s.stopName}</div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        </div>
        <div style="margin-top: 1.5rem;">
            <h3>班次安排</h3>
            <button class="btn btn-sm btn-primary" style="margin-bottom: 1rem;" onclick="openShiftModal('${routeId}')">+ 新增班次</button>
            ${routeShifts.length === 0 ? `
                <p style="color: #718096;">暂无班次</p>
            ` : `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>日期</th>
                                <th>类型</th>
                                <th>时间</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${routeShifts.map(shift => `
                                <tr>
                                    <td>${shift.date}</td>
                                    <td>${shift.type === 'morning' ? '早班' : '晚班'}</td>
                                    <td>${shift.startTime}</td>
                                    <td><span class="badge status-${shift.status}">${getStatusText(shift.status)}</span></td>
                                    <td><button class="btn btn-sm btn-primary" onclick="updateShiftStatus('${shift.id}')">更新状态</button></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `}
        </div>
    `);
}

async function openShiftModal(routeId) {
    const today = new Date().toISOString().split('T')[0];
    
    openModal('新增班次', `
        <form id="shiftForm">
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">日期</label>
                    <input type="date" class="form-input" name="date" value="${today}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">班次类型</label>
                    <select class="form-select" name="type" required>
                        <option value="morning">早班</option>
                        <option value="evening">晚班</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">发车时间</label>
                <input type="time" class="form-input" name="startTime" value="07:00" required>
            </div>
            <input type="hidden" name="routeId" value="${routeId}">
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">保存</button>
            </div>
        </form>
    `);
    
    document.getElementById('shiftForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            routeId: formData.get('routeId'),
            date: formData.get('date'),
            type: formData.get('type'),
            startTime: formData.get('startTime'),
            status: 'pending'
        };
        
        await postData('/shifts', data);
        showToast('班次已添加', 'success');
        closeModal();
        renderPage();
    });
}

async function updateShiftStatus(shiftId) {
    const statuses = ['pending', 'in_progress', 'completed'];
    const currentShift = currentData.shifts?.find(s => s.id === shiftId);
    const currentIndex = statuses.indexOf(currentShift?.status || 'pending');
    const nextStatus = statuses[(currentIndex + 1) % statuses.length];
    
    await putData(`/shifts/${shiftId}`, { status: nextStatus });
    showToast('状态已更新', 'success');
    closeModal();
    renderPage();
}

async function deleteRoute(routeId) {
    if (confirm('确定要删除这条线路吗？相关学生和班次数据也会受影响。')) {
        await deleteData(`/routes/${routeId}`);
        showToast('线路已删除', 'success');
        renderPage();
    }
}

async function renderStudents(container) {
    const [allStudents, routes] = await Promise.all([
        fetchData('/students'),
        fetchData('/routes')
    ]);
    
    const filteredStudents = filterState.studentRoute 
        ? allStudents?.filter(s => s.routeId === filterState.studentRoute) 
        : allStudents;
    
    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">👨‍🎓 学生管理</h2>
            <button class="btn btn-primary" onclick="openStudentModal()">+ 新增学生</button>
        </div>
        
        <div class="filters">
            <div class="filter-item">
                <label class="filter-label">线路筛选：</label>
                <select class="filter-select" id="studentRouteFilter" onchange="onStudentRouteFilterChange(this.value)">
                    <option value="">全部线路</option>
                    ${routes?.map(r => `<option value="${r.id}" ${filterState.studentRoute === r.id ? 'selected' : ''}>${r.name}</option>`).join('') || ''}
                </select>
            </div>
        </div>
        
        ${!filteredStudents || filteredStudents.length === 0 ? `
            <div class="empty-state">
                <div class="empty-state-icon">👨‍🎓</div>
                <h3>${filterState.studentRoute ? '该线路暂无学生' : '暂无学生'}</h3>
                <p>点击上方按钮添加学生信息</p>
            </div>
        ` : `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>姓名</th>
                            <th>年级班级</th>
                            <th>所属线路</th>
                            <th>上车站点</th>
                            <th>家长姓名</th>
                            <th>联系电话</th>
                            <th>操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredStudents.map(student => {
                            const route = routes?.find(r => r.id === student.routeId);
                            return `
                                <tr>
                                    <td><strong>${student.name}</strong></td>
                                    <td>${student.grade} ${student.className}</td>
                                    <td><span class="badge badge-info">${route?.name || '未分配'}</span></td>
                                    <td>${student.stopName || '-'}</td>
                                    <td>${student.parentName || '-'}</td>
                                    <td>${student.parentPhone || '-'}</td>
                                    <td>
                                        <button class="btn btn-sm btn-primary" onclick="openStudentModal('${student.id}')">编辑</button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteStudent('${student.id}')">删除</button>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `}
    `;
    
    currentData.students = allStudents;
    currentData.routes = routes;
}

function onStudentRouteFilterChange(routeId) {
    filterState.studentRoute = routeId;
    renderPage();
}

async function openStudentModal(studentId = null) {
    const student = studentId ? currentData.students?.find(s => s.id === studentId) : null;
    const routes = currentData.routes || [];
    
    openModal(student ? '编辑学生' : '新增学生', `
        <form id="studentForm">
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">学生姓名</label>
                    <input type="text" class="form-input" name="name" value="${student?.name || ''}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">年级</label>
                    <select class="form-select" name="grade" required>
                        <option value="一年级" ${student?.grade === '一年级' ? 'selected' : ''}>一年级</option>
                        <option value="二年级" ${student?.grade === '二年级' ? 'selected' : ''}>二年级</option>
                        <option value="三年级" ${student?.grade === '三年级' ? 'selected' : ''}>三年级</option>
                        <option value="四年级" ${student?.grade === '四年级' ? 'selected' : ''}>四年级</option>
                        <option value="五年级" ${student?.grade === '五年级' ? 'selected' : ''}>五年级</option>
                        <option value="六年级" ${student?.grade === '六年级' ? 'selected' : ''}>六年级</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">班级</label>
                    <select class="form-select" name="className" required>
                        <option value="一班" ${student?.className === '一班' ? 'selected' : ''}>一班</option>
                        <option value="二班" ${student?.className === '二班' ? 'selected' : ''}>二班</option>
                        <option value="三班" ${student?.className === '三班' ? 'selected' : ''}>三班</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">所属线路</label>
                    <select class="form-select" name="routeId" required>
                        <option value="">请选择线路</option>
                        ${routes.map(r => `<option value="${r.id}" ${student?.routeId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">上车站点</label>
                <input type="text" class="form-input" name="stopName" value="${student?.stopName || ''}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">家长姓名</label>
                    <input type="text" class="form-input" name="parentName" value="${student?.parentName || ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">联系电话</label>
                    <input type="tel" class="form-input" name="parentPhone" value="${student?.parentPhone || ''}">
                </div>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">保存</button>
            </div>
        </form>
    `);
    
    document.getElementById('studentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            grade: formData.get('grade'),
            className: formData.get('className'),
            routeId: formData.get('routeId'),
            stopName: formData.get('stopName'),
            parentName: formData.get('parentName'),
            parentPhone: formData.get('parentPhone')
        };
        
        if (student) {
            await putData(`/students/${studentId}`, data);
            showToast('学生信息已更新', 'success');
        } else {
            await postData('/students', data);
            showToast('学生已添加', 'success');
        }
        
        closeModal();
        renderPage();
    });
}

async function deleteStudent(studentId) {
    if (confirm('确定要删除这名学生吗？')) {
        await deleteData(`/students/${studentId}`);
        showToast('学生已删除', 'success');
        renderPage();
    }
}

async function renderAttendance(container) {
    const [routes, shifts, students, attendances, leaves] = await Promise.all([
        fetchData('/routes'),
        fetchData('/shifts'),
        fetchData('/students'),
        fetchData('/attendance'),
        fetchData('/leaves')
    ]);
    
    const selectedDate = filterState.attendanceDate;
    const selectedRoute = filterState.attendanceRoute;
    
    let filteredShifts = shifts?.filter(s => s.date === selectedDate) || [];
    if (selectedRoute) {
        filteredShifts = filteredShifts.filter(s => s.routeId === selectedRoute);
    }
    
    const selectedShiftId = currentData.selectedShift || (filteredShifts[0]?.id);
    
    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">✅ 签到点名</h2>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">选择班次</h3>
            </div>
            <div class="card-body">
                <div class="filters">
                    <div class="filter-item">
                        <label class="filter-label">线路：</label>
                        <select class="filter-select" id="attendanceRouteFilter" onchange="onAttendanceRouteFilterChange(this.value)">
                            <option value="">全部线路</option>
                            ${routes?.map(r => `<option value="${r.id}" ${selectedRoute === r.id ? 'selected' : ''}>${r.name}</option>`).join('') || ''}
                        </select>
                    </div>
                    <div class="filter-item">
                        <label class="filter-label">日期：</label>
                        <input type="date" class="filter-select" id="attendanceDateFilter" value="${selectedDate}" onchange="onAttendanceDateFilterChange(this.value)">
                    </div>
                </div>
                
                <div id="shiftsList">
                    ${filteredShifts.length === 0 ? `
                        <div class="empty-state" style="padding: 2rem;">
                            <div class="empty-state-icon" style="font-size: 2rem;">📅</div>
                            <h3>暂无班次</h3>
                            <p>${selectedDate} ${selectedRoute ? '所选线路' : ''}暂无安排班次</p>
                        </div>
                    ` : filteredShifts.map(shift => {
                        const route = routes?.find(r => r.id === shift.routeId);
                        const isSelected = shift.id === selectedShiftId;
                        const routeStudents = students?.filter(s => s.routeId === shift.routeId) || [];
                        const shiftAttendances = attendances?.filter(a => a.shiftId === shift.id) || [];
                        
                        return `
                            <div class="shift-card" style="border-color: ${isSelected ? '#667eea' : '#e2e8f0'};">
                                <div class="shift-header">
                                    <div class="shift-info">
                                        <span class="shift-name">${route?.name || '未知线路'} - ${shift.type === 'morning' ? '早班' : '晚班'}</span>
                                        <span class="badge status-${shift.status}">${getStatusText(shift.status)}</span>
                                    </div>
                                    <div>
                                        <span style="color: #718096;">发车时间：${shift.startTime}</span>
                                        <button class="btn btn-sm btn-primary" style="margin-left: 1rem;" onclick="selectShift('${shift.id}')">
                                            ${isSelected ? '已选择' : '选择此班次'}
                                        </button>
                                    </div>
                                </div>
                                ${isSelected ? `
                                    <div style="margin-top: 1rem;">
                                        <div style="margin-bottom: 1rem; display: flex; gap: 1rem; flex-wrap: wrap;">
                                            <button class="btn btn-sm btn-success" onclick="markAllOnBoard('${shift.id}')">全部上车</button>
                                            <button class="btn btn-sm btn-warning" onclick="markAllAbsent('${shift.id}')">全部缺勤</button>
                                            ${shift.type === 'morning' ? `<button class="btn btn-sm btn-secondary" onclick="markAllArrived('${shift.id}')">全部到站</button>` : ''}
                                        </div>
                                        <div class="student-grid">
                                            ${routeStudents.map(student => {
                                                const attendance = shiftAttendances.find(a => a.studentId === student.id);
                                                const isOnLeave = leaves?.some(l => l.studentId === student.id && l.date === selectedDate && l.status === 'approved');
                                                let statusClass = '';
                                                let statusText = '未签到';
                                                
                                                if (isOnLeave) {
                                                    statusClass = 'absent';
                                                    statusText = '请假';
                                                } else if (attendance?.status === 'on_board') {
                                                    statusClass = 'checked';
                                                    statusText = '已上车';
                                                } else if (attendance?.status === 'left') {
                                                    statusClass = 'checked';
                                                    statusText = '已下车';
                                                } else if (attendance?.status === 'absent') {
                                                    statusClass = 'absent';
                                                    statusText = '缺勤';
                                                }
                                                
                                                return `
                                                    <div class="student-card ${statusClass}" onclick="toggleAttendance('${shift.id}', '${student.id}', '${student.name}', '${isOnLeave}')">
                                                        <div class="student-name">${student.name}</div>
                                                        <div class="student-stop">${student.stopName}</div>
                                                        <div style="font-size: 0.8rem; color: ${statusClass ? (statusClass === 'checked' ? '#38a169' : '#e53e3e') : '#718096'}; font-weight: 500;">${statusText}</div>
                                                    </div>
                                                `;
                                            }).join('')}
                                        </div>
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
    
    currentData.routes = routes;
    currentData.shifts = shifts;
    currentData.students = students;
    currentData.attendances = attendances;
    currentData.leaves = leaves;
}

function onAttendanceRouteFilterChange(routeId) {
    filterState.attendanceRoute = routeId;
    currentData.selectedShift = null;
    renderPage();
}

function onAttendanceDateFilterChange(date) {
    filterState.attendanceDate = date;
    currentData.selectedShift = null;
    renderPage();
}

function selectShift(shiftId) {
    currentData.selectedShift = shiftId;
    renderPage();
}

async function toggleAttendance(shiftId, studentId, studentName, isOnLeave) {
    if (isOnLeave === 'true') {
        showToast('该学生今日已请假', 'info');
        return;
    }
    
    const attendance = currentData.attendances?.find(a => a.shiftId === shiftId && a.studentId === studentId);
    const shift = currentData.shifts?.find(s => s.id === shiftId);
    
    let newStatus;
    if (!attendance || attendance.status === 'absent') {
        newStatus = 'on_board';
    } else if (attendance.status === 'on_board') {
        newStatus = 'left';
    } else {
        newStatus = 'absent';
    }
    
    if (attendance) {
        await putData(`/attendance/${attendance.id}`, { status: newStatus });
    } else {
        await postData('/attendance', { shiftId, studentId, status: newStatus });
    }
    
    const timeStr = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    
    if (newStatus === 'on_board') {
        await postData('/notifications', {
            studentId,
            type: 'board',
            message: `${studentName} 已于 ${timeStr} 上车`,
            time: new Date().toISOString()
        });
        showToast(`${studentName} 已上车，通知已发送`, 'success');
    } else if (newStatus === 'left') {
        if (shift && shift.type === 'morning') {
            await postData('/notifications', {
                studentId,
                type: 'arrival',
                message: `${studentName} 已到达学校`,
                time: new Date().toISOString()
            });
            showToast(`${studentName} 已到站，到站提醒已发送`, 'info');
        } else {
            await postData('/notifications', {
                studentId,
                type: 'leave',
                message: `${studentName} 已于 ${timeStr} 下车`,
                time: new Date().toISOString()
            });
            showToast(`${studentName} 已下车，通知已发送`, 'success');
        }
    } else if (newStatus === 'absent') {
        await postData('/notifications', {
            studentId,
            type: 'absent',
            message: `${studentName} 今日缺勤，请确认`,
            time: new Date().toISOString()
        });
        showToast(`${studentName} 标记为缺勤`, 'warning');
    }
    
    renderPage();
}

async function markAllOnBoard(shiftId) {
    const shift = currentData.shifts?.find(s => s.id === shiftId);
    const routeStudents = currentData.students?.filter(s => s.routeId === shift.routeId) || [];
    const selectedDate = filterState.attendanceDate;
    const timeStr = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    let notifiedCount = 0;
    
    for (const student of routeStudents) {
        const isOnLeave = currentData.leaves?.some(l => l.studentId === student.id && l.date === selectedDate && l.status === 'approved');
        if (isOnLeave) continue;
        
        const attendance = currentData.attendances?.find(a => a.shiftId === shiftId && a.studentId === student.id);
        if (!attendance || attendance.status !== 'on_board') {
            if (attendance) {
                await putData(`/attendance/${attendance.id}`, { status: 'on_board' });
            } else {
                await postData('/attendance', { shiftId, studentId: student.id, status: 'on_board' });
            }
            
            await postData('/notifications', {
                studentId: student.id,
                type: 'board',
                message: `${student.name} 已于 ${timeStr} 上车`,
                time: new Date().toISOString()
            });
            notifiedCount++;
        }
    }
    
    showToast(`已全部标记为上车，发送 ${notifiedCount} 条通知`, 'success');
    renderPage();
}

async function markAllAbsent(shiftId) {
    const shift = currentData.shifts?.find(s => s.id === shiftId);
    const routeStudents = currentData.students?.filter(s => s.routeId === shift.routeId) || [];
    const selectedDate = filterState.attendanceDate;
    let notifiedCount = 0;
    
    for (const student of routeStudents) {
        const isOnLeave = currentData.leaves?.some(l => l.studentId === student.id && l.date === selectedDate && l.status === 'approved');
        if (isOnLeave) continue;
        
        const attendance = currentData.attendances?.find(a => a.shiftId === shiftId && a.studentId === student.id);
        if (!attendance || attendance.status !== 'absent') {
            if (attendance) {
                await putData(`/attendance/${attendance.id}`, { status: 'absent' });
            } else {
                await postData('/attendance', { shiftId, studentId: student.id, status: 'absent' });
            }
            
            await postData('/notifications', {
                studentId: student.id,
                type: 'absent',
                message: `${student.name} 今日缺勤，请确认`,
                time: new Date().toISOString()
            });
            notifiedCount++;
        }
    }
    
    showToast(`已全部标记为缺勤，发送 ${notifiedCount} 条异常通知`, 'warning');
    renderPage();
}

async function markAllArrived(shiftId) {
    const shift = currentData.shifts?.find(s => s.id === shiftId);
    
    if (!shift || shift.type !== 'morning') {
        showToast('到站提醒仅早班可用', 'warning');
        return;
    }
    
    const routeStudents = currentData.students?.filter(s => s.routeId === shift.routeId) || [];
    const selectedDate = filterState.attendanceDate;
    let notifiedCount = 0;
    
    for (const student of routeStudents) {
        const isOnLeave = currentData.leaves?.some(l => l.studentId === student.id && l.date === selectedDate && l.status === 'approved');
        if (isOnLeave) continue;
        
        const attendance = currentData.attendances?.find(a => a.shiftId === shiftId && a.studentId === student.id);
        if (attendance && attendance.status === 'on_board') {
            await putData(`/attendance/${attendance.id}`, { status: 'left' });
            
            await postData('/notifications', {
                studentId: student.id,
                type: 'arrival',
                message: `${student.name} 已到达学校`,
                time: new Date().toISOString()
            });
            notifiedCount++;
        }
    }
    
    showToast(`已全部标记为到站，发送 ${notifiedCount} 条到站提醒`, 'info');
    renderPage();
}


async function renderLeaves(container) {
    const [leaves, students] = await Promise.all([
        fetchData('/leaves'),
        fetchData('/students')
    ]);
    
    const pendingLeaves = leaves?.filter(l => l.status === 'pending') || [];
    const approvedLeaves = leaves?.filter(l => l.status === 'approved') || [];
    
    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">📝 请假管理</h2>
            <button class="btn btn-primary" onclick="openLeaveModal()">+ 新增请假</button>
        </div>
        
        ${pendingLeaves.length > 0 ? `
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">待审批 (${pendingLeaves.length})</h3>
                </div>
                <div class="card-body">
                    ${pendingLeaves.map(leave => {
                        const student = students?.find(s => s.id === leave.studentId);
                        return `
                            <div class="leave-item">
                                <div class="leave-info">
                                    <div class="leave-student">${student?.name || '未知学生'} · ${leave.date}</div>
                                    <div class="leave-reason">请假原因：${leave.reason}</div>
                                </div>
                                <div class="leave-actions">
                                    <button class="btn btn-sm btn-success" onclick="approveLeave('${leave.id}')">批准</button>
                                    <button class="btn btn-sm btn-danger" onclick="rejectLeave('${leave.id}')">拒绝</button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        ` : ''}
        
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">已批准 (${approvedLeaves.length})</h3>
            </div>
            <div class="card-body">
                ${approvedLeaves.length === 0 ? `
                    <div class="empty-state" style="padding: 2rem;">
                        <div class="empty-state-icon" style="font-size: 2rem;">📋</div>
                        <h3>暂无已批准的请假</h3>
                    </div>
                ` : approvedLeaves.map(leave => {
                    const student = students?.find(s => s.id === leave.studentId);
                    return `
                        <div class="leave-item">
                            <div class="leave-info">
                                <div class="leave-student">${student?.name || '未知学生'} · ${leave.date}</div>
                                <div class="leave-reason">请假原因：${leave.reason}</div>
                            </div>
                            <span class="badge badge-success">已批准</span>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
    
    currentData.leaves = leaves;
    currentData.students = students;
}

async function openLeaveModal() {
    const students = currentData.students || [];
    const today = new Date().toISOString().split('T')[0];
    
    openModal('新增请假', `
        <form id="leaveForm">
            <div class="form-group">
                <label class="form-label">选择学生</label>
                <select class="form-select" name="studentId" required>
                    <option value="">请选择学生</option>
                    ${students.map(s => `<option value="${s.id}">${s.name} (${s.grade}${s.className})</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">请假日期</label>
                <input type="date" class="form-input" name="date" value="${today}" required>
            </div>
            <div class="form-group">
                <label class="form-label">请假原因</label>
                <textarea class="form-textarea" name="reason" required placeholder="请详细说明请假原因..."></textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
                <button type="submit" class="btn btn-primary">提交申请</button>
            </div>
        </form>
    `);
    
    document.getElementById('leaveForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            studentId: formData.get('studentId'),
            date: formData.get('date'),
            reason: formData.get('reason'),
            status: 'pending'
        };
        
        await postData('/leaves', data);
        showToast('请假申请已提交', 'success');
        closeModal();
        renderPage();
    });
}

async function approveLeave(leaveId) {
    await putData(`/leaves/${leaveId}`, { status: 'approved' });
    showToast('请假已批准', 'success');
    renderPage();
}

async function rejectLeave(leaveId) {
    await putData(`/leaves/${leaveId}`, { status: 'rejected' });
    showToast('请假已拒绝', 'info');
    renderPage();
}

async function renderNotifications(container) {
    const [notifications, students] = await Promise.all([
        fetchData('/notifications'),
        fetchData('/students')
    ]);
    
    container.innerHTML = `
        <div class="page-header">
            <h2 class="page-title">🔔 通知记录</h2>
        </div>
        
        <div class="card">
            <div class="card-body">
                ${!notifications || notifications.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔕</div>
                        <h3>暂无通知</h3>
                        <p>学生上下车时会自动发送通知</p>
                    </div>
                ` : `
                    ${notifications.slice().reverse().map(n => {
                        const student = students?.find(s => s.id === n.studentId);
                        return `
                            <div class="notification-item ${!n.read ? 'unread' : ''}">
                                <div class="notification-icon ${n.type}">${getNotificationIcon(n.type)}</div>
                                <div class="notification-content">
                                    <div class="notification-text">${n.message}</div>
                                    <div class="notification-time">
                                        ${student ? `${student.name} · ` : ''}${formatTime(n.time)}
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                `}
            </div>
        </div>
    `;
}
