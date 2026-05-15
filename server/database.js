let routes = [];
let students = [];
let shifts = [];
let attendances = [];
let leaves = [];
let notifications = [];

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function initSampleData() {
  routes = [
    {
      id: 'r1',
      name: '城东线',
      description: '从城东小学出发，途经阳光花园、东方明珠、滨江花园',
      stops: ['城东小学', '阳光花园', '东方明珠', '滨江花园'],
      driverName: '张师傅',
      teacherName: '李老师',
      capacity: 45,
      createdAt: new Date().toISOString()
    },
    {
      id: 'r2',
      name: '城西线',
      description: '从城西小学出发，途经翠苑小区、花园新村、科技园区',
      stops: ['城西小学', '翠苑小区', '花园新村', '科技园区'],
      driverName: '王师傅',
      teacherName: '陈老师',
      capacity: 40,
      createdAt: new Date().toISOString()
    }
  ];

  students = [
    { id: 's1', name: '小明', grade: '三年级', className: '一班', routeId: 'r1', stopName: '阳光花园', parentName: '王明', parentPhone: '13800138001', createdAt: new Date().toISOString() },
    { id: 's2', name: '小红', grade: '二年级', className: '三班', routeId: 'r1', stopName: '东方明珠', parentName: '李华', parentPhone: '13800138002', createdAt: new Date().toISOString() },
    { id: 's3', name: '小华', grade: '四年级', className: '二班', routeId: 'r1', stopName: '滨江花园', parentName: '张伟', parentPhone: '13800138003', createdAt: new Date().toISOString() },
    { id: 's4', name: '小李', grade: '三年级', className: '一班', routeId: 'r2', stopName: '翠苑小区', parentName: '赵强', parentPhone: '13800138004', createdAt: new Date().toISOString() },
    { id: 's5', name: '小张', grade: '五年级', className: '二班', routeId: 'r2', stopName: '花园新村', parentName: '孙丽', parentPhone: '13800138005', createdAt: new Date().toISOString() }
  ];

  const today = new Date().toISOString().split('T')[0];
  shifts = [
    { id: 'sh1', routeId: 'r1', date: today, type: 'morning', startTime: '07:00', status: 'completed', createdAt: new Date().toISOString() },
    { id: 'sh2', routeId: 'r1', date: today, type: 'evening', startTime: '16:30', status: 'in_progress', createdAt: new Date().toISOString() },
    { id: 'sh3', routeId: 'r2', date: today, type: 'morning', startTime: '07:15', status: 'completed', createdAt: new Date().toISOString() }
  ];

  attendances = [
    { id: 'a1', shiftId: 'sh1', studentId: 's1', status: 'on_board', boardTime: '2026-05-15T07:05:00Z', createdAt: new Date().toISOString() },
    { id: 'a2', shiftId: 'sh1', studentId: 's2', status: 'on_board', boardTime: '2026-05-15T07:10:00Z', createdAt: new Date().toISOString() },
    { id: 'a3', shiftId: 'sh1', studentId: 's3', status: 'absent', createdAt: new Date().toISOString() },
    { id: 'a4', shiftId: 'sh3', studentId: 's4', status: 'on_board', boardTime: '2026-05-15T07:20:00Z', createdAt: new Date().toISOString() },
    { id: 'a5', shiftId: 'sh3', studentId: 's5', status: 'left', boardTime: '2026-05-15T07:25:00Z', leaveTime: '2026-05-15T16:40:00Z', createdAt: new Date().toISOString() }
  ];

  leaves = [
    { id: 'l1', studentId: 's3', date: today, reason: '身体不适，需要在家休息', status: 'approved', createdAt: new Date().toISOString() }
  ];

  notifications = [
        { id: 'n1', studentId: 's1', type: 'board', message: '小明已于 07:05 上车', time: '2026-05-15T07:05:00Z', read: true, createdAt: new Date().toISOString() },
        { id: 'n2', studentId: 's2', type: 'board', message: '小红已于 07:10 上车', time: '2026-05-15T07:10:00Z', read: true, createdAt: new Date().toISOString() },
        { id: 'n3', studentId: 's3', type: 'absent', message: '小华今日缺勤，请确认', time: '2026-05-15T07:30:00Z', read: false, createdAt: new Date().toISOString() },
        { id: 'n4', studentId: 's5', type: 'leave', message: '小张已于 16:40 下车', time: '2026-05-15T16:40:00Z', read: false, createdAt: new Date().toISOString() },
        { id: 'n5', studentId: 's1', type: 'arrival', message: '小明已到达学校', time: '2026-05-15T07:45:00Z', read: true, createdAt: new Date().toISOString() },
        { id: 'n6', studentId: 's2', type: 'arrival', message: '小红已到达学校', time: '2026-05-15T07:45:00Z', read: true, createdAt: new Date().toISOString() },
        { id: 'n7', studentId: 's4', type: 'arrival', message: '小李已到达学校', time: '2026-05-15T07:50:00Z', read: false, createdAt: new Date().toISOString() }
    ];
}

initSampleData();

module.exports = {
  getRoutes: () => routes,
  getRouteById: (id) => routes.find(r => r.id === id),
  createRoute: (data) => {
    const route = { id: generateId(), ...data, createdAt: new Date().toISOString() };
    routes.push(route);
    return route;
  },
  updateRoute: (id, data) => {
    const index = routes.findIndex(r => r.id === id);
    if (index === -1) return null;
    routes[index] = { ...routes[index], ...data };
    return routes[index];
  },
  deleteRoute: (id) => {
    const index = routes.findIndex(r => r.id === id);
    if (index === -1) return false;
    routes.splice(index, 1);
    return true;
  },

  getStudents: (routeId) => routeId ? students.filter(s => s.routeId === routeId) : students,
  getStudentById: (id) => students.find(s => s.id === id),
  createStudent: (data) => {
    const student = { id: generateId(), ...data, createdAt: new Date().toISOString() };
    students.push(student);
    return student;
  },
  updateStudent: (id, data) => {
    const index = students.findIndex(s => s.id === id);
    if (index === -1) return null;
    students[index] = { ...students[index], ...data };
    return students[index];
  },
  deleteStudent: (id) => {
    const index = students.findIndex(s => s.id === id);
    if (index === -1) return false;
    students.splice(index, 1);
    return true;
  },

  getShifts: (routeId, date) => {
    let result = shifts;
    if (routeId) result = result.filter(s => s.routeId === routeId);
    if (date) result = result.filter(s => s.date === date);
    return result;
  },
  getShiftById: (id) => shifts.find(s => s.id === id),
  createShift: (data) => {
    const shift = { id: generateId(), ...data, status: 'pending', createdAt: new Date().toISOString() };
    shifts.push(shift);
    return shift;
  },
  updateShift: (id, data) => {
    const index = shifts.findIndex(s => s.id === id);
    if (index === -1) return null;
    shifts[index] = { ...shifts[index], ...data };
    return shifts[index];
  },

  getAttendances: (shiftId, studentId) => {
    let result = attendances;
    if (shiftId) result = result.filter(a => a.shiftId === shiftId);
    if (studentId) result = result.filter(a => a.studentId === studentId);
    return result;
  },
  createAttendance: (data) => {
    const attendance = { id: generateId(), ...data, createdAt: new Date().toISOString() };
    attendances.push(attendance);
    return attendance;
  },
  updateAttendance: (id, data) => {
    const index = attendances.findIndex(a => a.id === id);
    if (index === -1) return null;
    attendances[index] = { ...attendances[index], ...data };
    return attendances[index];
  },

  getLeaves: (studentId, date) => {
    let result = leaves;
    if (studentId) result = result.filter(l => l.studentId === studentId);
    if (date) result = result.filter(l => l.date === date);
    return result;
  },
  createLeave: (data) => {
    const leave = { id: generateId(), ...data, status: 'pending', createdAt: new Date().toISOString() };
    leaves.push(leave);
    return leave;
  },
  updateLeave: (id, data) => {
    const index = leaves.findIndex(l => l.id === id);
    if (index === -1) return null;
    leaves[index] = { ...leaves[index], ...data };
    return leaves[index];
  },

  getNotifications: (studentId) => studentId ? notifications.filter(n => n.studentId === studentId) : notifications,
  createNotification: (data) => {
    const notification = { id: generateId(), ...data, read: false, createdAt: new Date().toISOString() };
    notifications.push(notification);
    return notification;
  },

  getAlerts: (date) => {
    const today = date || new Date().toISOString().split('T')[0];
    const todayShifts = shifts.filter(s => s.date === today);
    const alerts = [];
    
    todayShifts.forEach(shift => {
      const routeStudents = students.filter(s => s.routeId === shift.routeId);
      const shiftAttendances = attendances.filter(a => a.shiftId === shift.id);
      
      routeStudents.forEach(student => {
        const attendance = shiftAttendances.find(a => a.studentId === student.id);
        const studentLeave = leaves.find(l => l.studentId === student.id && l.date === today && l.status === 'approved');
        
        if (!studentLeave && (!attendance || attendance.status === 'absent')) {
          alerts.push({
            type: 'absent',
            studentId: student.id,
            studentName: student.name,
            shiftId: shift.id,
            routeName: routes.find(r => r.id === shift.routeId)?.name,
            message: `${student.name} 今日未上车，请确认`,
            time: new Date().toISOString()
          });
        }
      });
    });
    
    return alerts;
  }
};
