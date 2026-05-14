const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { loadData, saveData, getDefaultData } = require('./data/database');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

let tokens = {};

function getTokenFromReq(req) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return req.headers['x-auth-token'];
}

function getCurrentUser(req) {
  const token = getTokenFromReq(req);
  if (token && tokens[token]) {
    return tokens[token].user;
  }
  return null;
}

function setCurrentUser(token, user) {
  tokens[token] = { user, createdAt: Date.now() };
}

function clearToken(token) {
  if (token) {
    delete tokens[token];
  }
}

const ROLES = {
  MANAGER: 'manager',
  FRONTDESK: 'frontdesk',
  HOUSEKEEPING: 'housekeeping',
  MAINTENANCE: 'maintenance'
};

const TICKET_STATUS = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CLOSED: 'closed',
  CANCELLED: 'cancelled'
};

const ROOM_STATUS = {
  CLEAN: 'clean',
  OCCUPIED: 'occupied',
  DIRTY: 'dirty',
  INSPECTION: 'inspection'
};

function ensureAuth(req, res, next) {
  const user = getCurrentUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: '请先登录' });
  }
  req.user = user;
  next();
}

function requireRoles(roles) {
  return function(req, res, next) {
    const user = getCurrentUser(req);
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ success: false, message: '权限不足' });
    }
    req.user = user;
    next();
  };
}

function success(data, message = '操作成功') {
  return { success: true, message, data };
}

function error(message, status = 400) {
  return { success: false, message };
}

function formatDate(date) {
  return new Date(date).toISOString();
}

function getNow() {
  return formatDate(new Date());
}

function isOverdue(dueTime) {
  if (!dueTime) return false;
  return new Date(dueTime) < new Date();
}

function generateTicketNumber() {
  const now = new Date();
  const dateStr = now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0');
  const data = loadData();
  const todayTickets = data.tickets.filter(t => t.ticketNumber.startsWith('T' + dateStr));
  const count = (todayTickets.length + 1).toString().padStart(3, '0');
  return `T${dateStr}${count}`;
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json(error('请输入用户名和密码'));
  }

  const data = loadData();
  const user = data.users.find(u => u.username === username && u.password === password);
  
  if (!user) {
    return res.status(401).json(error('用户名或密码错误'));
  }
  
  if (user.status !== 'active') {
    return res.status(403).json(error('账号已停用'));
  }

  const token = 'token-' + uuidv4();
  const safeUser = { ...user };
  delete safeUser.password;
  
  setCurrentUser(token, safeUser);
  
  res.json(success({ user: safeUser, token }, '登录成功'));
});

app.post('/api/auth/logout', (req, res) => {
  const token = getTokenFromReq(req);
  clearToken(token);
  res.json(success(null, '已退出登录'));
});

app.get('/api/auth/me', (req, res) => {
  const user = getCurrentUser(req);
  if (user) {
    res.json(success(user));
  } else {
    res.status(401).json(error('未登录'));
  }
});

app.get('/api/users', ensureAuth, requireRoles([ROLES.MANAGER]), (req, res) => {
  const data = loadData();
  const users = data.users.map(u => {
    const { password, ...safe } = u;
    return safe;
  });
  res.json(success(users));
});

app.get('/api/users/maintenance', ensureAuth, (req, res) => {
  const data = loadData();
  const engineers = data.users
    .filter(u => u.role === ROLES.MAINTENANCE && u.status === 'active')
    .map(u => {
      const { password, ...safe } = u;
      return safe;
    });
  res.json(success(engineers));
});

app.get('/api/rooms', ensureAuth, (req, res) => {
  const data = loadData();
  const { status, floor, isOutOfService } = req.query;
  let rooms = [...data.rooms];
  
  if (status) {
    rooms = rooms.filter(r => r.status === status);
  }
  if (floor) {
    rooms = rooms.filter(r => r.floor === parseInt(floor));
  }
  if (isOutOfService !== undefined) {
    rooms = rooms.filter(r => r.isOutOfService === (isOutOfService === 'true'));
  }
  
  rooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
  res.json(success(rooms));
});

app.get('/api/rooms/:id', ensureAuth, (req, res) => {
  const data = loadData();
  const room = data.rooms.find(r => r.id === req.params.id);
  if (!room) {
    return res.status(404).json(error('房间不存在'));
  }
  
  const roomTickets = data.tickets.filter(t => t.roomId === room.id);
  const history = data.roomStatusHistory
    .filter(h => h.roomId === room.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  res.json(success({ room, tickets: roomTickets, history }));
});

app.put('/api/rooms/:id/status', ensureAuth, (req, res) => {
  const { status, reason } = req.body;
  if (!status) {
    return res.status(400).json(error('状态不能为空'));
  }
  
  const data = loadData();
  const roomIndex = data.rooms.findIndex(r => r.id === req.params.id);
  
  if (roomIndex === -1) {
    return res.status(404).json(error('房间不存在'));
  }
  
  const oldRoom = { ...data.rooms[roomIndex] };
  const fromStatus = oldRoom.status;
  
  data.rooms[roomIndex].status = status;
  data.rooms[roomIndex].updatedAt = getNow();
  
  data.roomStatusHistory.push({
    id: 'history-' + uuidv4(),
    roomId: oldRoom.id,
    roomNumber: oldRoom.roomNumber,
    fromStatus,
    toStatus: status,
    changedBy: req.user.id,
    changedByName: req.user.name,
    reason: reason || '状态变更',
    isOutOfServiceChange: false,
    createdAt: getNow()
  });
  
  saveData(data);
  res.json(success(data.rooms[roomIndex], '状态更新成功'));
});

app.put('/api/rooms/:id/out-of-service', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.FRONTDESK]), (req, res) => {
  const { isOutOfService, reason } = req.body;
  const data = loadData();
  const roomIndex = data.rooms.findIndex(r => r.id === req.params.id);
  
  if (roomIndex === -1) {
    return res.status(404).json(error('房间不存在'));
  }
  
  const oldRoom = { ...data.rooms[roomIndex] };
  const oldStatus = oldRoom.isOutOfService;
  
  if (isOutOfService && !reason) {
    return res.status(400).json(error('请填写停用原因'));
  }
  
  data.rooms[roomIndex].isOutOfService = isOutOfService;
  data.rooms[roomIndex].outOfServiceReason = isOutOfService ? reason : null;
  data.rooms[roomIndex].outOfServiceStart = isOutOfService ? getNow() : null;
  data.rooms[roomIndex].updatedAt = getNow();
  
  data.roomStatusHistory.push({
    id: 'history-' + uuidv4(),
    roomId: oldRoom.id,
    roomNumber: oldRoom.roomNumber,
    fromStatus: oldRoom.status,
    toStatus: oldRoom.status,
    changedBy: req.user.id,
    changedByName: req.user.name,
    reason: isOutOfService ? `房间停用：${reason}` : '房间恢复使用',
    isOutOfServiceChange: true,
    fromOutOfService: oldStatus,
    toOutOfService: isOutOfService,
    outOfServiceReason: isOutOfService ? reason : null,
    createdAt: getNow()
  });
  
  saveData(data);
  res.json(success(data.rooms[roomIndex], isOutOfService ? '房间已停用' : '房间已恢复'));
});

app.get('/api/tickets', ensureAuth, (req, res) => {
  const data = loadData();
  const { status, roomId, assignedTo, reporterId, category } = req.query;
  
  let tickets = [...data.tickets];
  
  if (status) {
    tickets = tickets.filter(t => t.status === status);
  }
  if (roomId) {
    tickets = tickets.filter(t => t.roomId === roomId);
  }
  if (assignedTo) {
    tickets = tickets.filter(t => t.assignedTo === assignedTo);
  }
  if (reporterId) {
    tickets = tickets.filter(t => t.reporterId === reporterId);
  }
  if (category) {
    tickets = tickets.filter(t => t.category === category);
  }
  
  tickets = tickets.map(t => ({
    ...t,
    isOverdue: isOverdue(t.dueTime) && !['completed', 'closed', 'cancelled'].includes(t.status)
  }));
  
  tickets.sort((a, b) => {
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  
  res.json(success(tickets));
});

app.get('/api/tickets/:id', ensureAuth, (req, res) => {
  const data = loadData();
  const ticket = data.tickets.find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const maintenance = data.maintenance.find(m => m.ticketId === ticket.id);
  const evaluation = data.evaluations.find(e => e.ticketId === ticket.id);
  const room = data.rooms.find(r => r.id === ticket.roomId);
  const inspections = (data.inspections || []).filter(i => i.ticketId === ticket.id);
  
  res.json(success({
    ticket: {
      ...ticket,
      isOverdue: isOverdue(ticket.dueTime) && !['completed', 'closed', 'cancelled'].includes(ticket.status)
    },
    maintenance,
    evaluation,
    inspections,
    room
  }));
});

app.post('/api/tickets', ensureAuth, requireRoles([ROLES.FRONTDESK, ROLES.HOUSEKEEPING, ROLES.MANAGER]), (req, res) => {
  const { roomId, category, priority, title, description, images } = req.body;
  
  if (!roomId || !category || !title || !description) {
    return res.status(400).json(error('请填写必要信息'));
  }
  
  const data = loadData();
  const room = data.rooms.find(r => r.id === roomId);
  if (!room) {
    return res.status(404).json(error('房间不存在'));
  }
  
  const categoryNames = {
    plumbing: '水电维修',
    hvac: '空调系统',
    electric: '电器设备',
    furniture: '家具设备',
    security: '门锁安防',
    other: '其他'
  };
  
  const priorityHours = {
    urgent: 2,
    high: 4,
    medium: 24,
    low: 48
  };
  
  const now = new Date();
  const dueTime = new Date(now.getTime() + (priorityHours[priority] || 24) * 60 * 60 * 1000);
  
  const ticket = {
    id: 'ticket-' + uuidv4(),
    ticketNumber: generateTicketNumber(),
    roomId,
    roomNumber: room.roomNumber,
    reporterId: req.user.id,
    reporterName: req.user.name,
    reporterRole: req.user.role,
    category,
    categoryName: categoryNames[category] || '其他',
    priority: priority || 'medium',
    title,
    description,
    status: TICKET_STATUS.PENDING,
    assignedTo: null,
    assignedName: null,
    createdAt: formatDate(now),
    dueTime: formatDate(dueTime),
    completedAt: null,
    closedAt: null,
    isUrgent: priority === 'urgent',
    estimatedTime: 60,
    actualTime: null,
    images: images || [],
    comments: []
  };
  
  data.tickets.push(ticket);
  
  const roomIndex = data.rooms.findIndex(r => r.id === roomId);
  if (roomIndex !== -1) {
    data.rooms[roomIndex].hasActiveTicket = true;
    data.rooms[roomIndex].updatedAt = getNow();
  }
  
  saveData(data);
  res.json(success(ticket, '报修工单创建成功'));
});

app.put('/api/tickets/:id/assign', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.HOUSEKEEPING]), (req, res) => {
  const { assignedTo, estimatedTime } = req.body;
  
  if (!assignedTo) {
    return res.status(400).json(error('请选择维修人员'));
  }
  
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  if (['completed', 'closed', 'cancelled'].includes(data.tickets[ticketIndex].status)) {
    return res.status(400).json(error('该工单已完成，无法派单'));
  }
  
  const engineer = data.users.find(u => u.id === assignedTo);
  if (!engineer || engineer.role !== ROLES.MAINTENANCE) {
    return res.status(400).json(error('无效的维修人员'));
  }
  
  data.tickets[ticketIndex].assignedTo = assignedTo;
  data.tickets[ticketIndex].assignedName = engineer.name;
  data.tickets[ticketIndex].status = TICKET_STATUS.ASSIGNED;
  data.tickets[ticketIndex].estimatedTime = estimatedTime || 60;
  
  saveData(data);
  res.json(success(data.tickets[ticketIndex], '派单成功'));
});

app.put('/api/tickets/:id/start', ensureAuth, requireRoles([ROLES.MAINTENANCE]), (req, res) => {
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const ticket = data.tickets[ticketIndex];
  
  if (ticket.assignedTo !== req.user.id) {
    return res.status(403).json(error('无权操作此工单'));
  }
  
  if (ticket.status !== 'assigned') {
    return res.status(400).json(error('工单状态不允许开始维修'));
  }
  
  data.tickets[ticketIndex].status = TICKET_STATUS.IN_PROGRESS;
  
  const maint = {
    id: 'maint-' + uuidv4(),
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    roomId: ticket.roomId,
    roomNumber: ticket.roomNumber,
    engineerId: req.user.id,
    engineerName: req.user.name,
    problemDescription: ticket.title,
    diagnosis: '',
    solution: '',
    status: 'in_progress',
    startedAt: getNow(),
    estimatedCompleteAt: null,
    completedAt: null,
    partsUsed: [],
    laborHours: 0,
    notes: '',
    createdAt: getNow(),
    updatedAt: getNow()
  };
  
  data.maintenance.push(maint);
  saveData(data);
  
  res.json(success({ ticket: data.tickets[ticketIndex], maintenance: maint }, '已开始维修'));
});

app.put('/api/tickets/:id/complete', ensureAuth, requireRoles([ROLES.MAINTENANCE]), (req, res) => {
  const { diagnosis, solution, partsUsed, laborHours, notes } = req.body;
  
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const ticket = data.tickets[ticketIndex];
  
  if (ticket.assignedTo !== req.user.id) {
    return res.status(403).json(error('无权操作此工单'));
  }
  
  if (ticket.status !== 'in_progress') {
    return res.status(400).json(error('工单状态不允许完成'));
  }
  
  data.tickets[ticketIndex].status = TICKET_STATUS.COMPLETED;
  data.tickets[ticketIndex].completedAt = getNow();
  if (laborHours) {
    data.tickets[ticketIndex].actualTime = laborHours * 60;
  }
  
  const maintIndex = data.maintenance.findIndex(m => m.ticketId === ticket.id);
  if (maintIndex !== -1) {
    data.maintenance[maintIndex].diagnosis = diagnosis || '';
    data.maintenance[maintIndex].solution = solution || '';
    data.maintenance[maintIndex].partsUsed = partsUsed || [];
    data.maintenance[maintIndex].laborHours = laborHours || 0;
    data.maintenance[maintIndex].notes = notes || '';
    data.maintenance[maintIndex].status = 'completed';
    data.maintenance[maintIndex].completedAt = getNow();
    data.maintenance[maintIndex].updatedAt = getNow();
    
    if (partsUsed && partsUsed.length > 0) {
      for (const part of partsUsed) {
        const partIndex = data.spareParts.findIndex(p => p.id === part.partId);
        if (partIndex !== -1) {
          data.spareParts[partIndex].stock -= part.quantity;
          data.spareParts[partIndex].isLowStock = data.spareParts[partIndex].stock <= data.spareParts[partIndex].minStock;
          data.spareParts[partIndex].updatedAt = getNow();
        }
      }
    }
  }
  
  const roomIndex = data.rooms.findIndex(r => r.id === ticket.roomId);
  if (roomIndex !== -1 && !data.rooms[roomIndex].isOutOfService) {
    data.rooms[roomIndex].status = ROOM_STATUS.INSPECTION;
    data.rooms[roomIndex].notes = '维修完成，等待保洁复查';
    data.rooms[roomIndex].updatedAt = getNow();
    
    data.roomStatusHistory.push({
      id: 'history-' + uuidv4(),
      roomId: ticket.roomId,
      roomNumber: ticket.roomNumber,
      fromStatus: 'dirty',
      toStatus: 'inspection',
      changedBy: req.user.id,
      changedByName: req.user.name,
      reason: '维修完成，等待保洁复查',
      isOutOfServiceChange: false,
      createdAt: getNow()
    });
  }
  
  saveData(data);
  res.json(success(data.tickets[ticketIndex], '维修完成，已进入复查流程'));
});

app.post('/api/tickets/:id/inspect/pass', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.HOUSEKEEPING]), (req, res) => {
  const { comment, restoreOutOfService } = req.body;
  
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const ticket = data.tickets[ticketIndex];
  
  if (ticket.status === 'closed') {
    return res.status(400).json(error('该工单已关闭，无法重复复查'));
  }
  
  if (ticket.status !== 'completed') {
    return res.status(400).json(error('只有已完成的工单才能复查通过'));
  }
  
  const existingPassedInspection = (data.inspections || []).find(
    i => i.ticketId === ticket.id && i.result === 'passed'
  );
  
  if (existingPassedInspection) {
    return res.status(400).json(error('该工单已通过复查，无法重复操作'));
  }
  
  const roomIndex = data.rooms.findIndex(r => r.id === ticket.roomId);
  let roomRestored = false;
  
  if (roomIndex !== -1) {
    const oldRoom = { ...data.rooms[roomIndex] };
    
    if (restoreOutOfService && data.rooms[roomIndex].isOutOfService) {
      data.rooms[roomIndex].isOutOfService = false;
      data.rooms[roomIndex].outOfServiceReason = null;
      data.rooms[roomIndex].outOfServiceStart = null;
      roomRestored = true;
    }
    
    data.rooms[roomIndex].status = ROOM_STATUS.CLEAN;
    data.rooms[roomIndex].notes = '';
    data.rooms[roomIndex].lastCleanedAt = getNow();
    data.rooms[roomIndex].updatedAt = getNow();
    
    const activeTickets = data.tickets.filter(
      t => t.roomId === ticket.roomId && 
           !['completed', 'closed', 'cancelled'].includes(t.status)
    );
    data.rooms[roomIndex].hasActiveTicket = activeTickets.length > 0;
    
    data.roomStatusHistory.push({
      id: 'history-' + uuidv4(),
      roomId: ticket.roomId,
      roomNumber: ticket.roomNumber,
      fromStatus: oldRoom.status,
      toStatus: 'clean',
      changedBy: req.user.id,
      changedByName: req.user.name,
      reason: roomRestored ? '复查通过，房间恢复使用' : '复查通过，房间已清洁',
      isOutOfServiceChange: roomRestored,
      fromOutOfService: oldRoom.isOutOfService,
      toOutOfService: false,
      createdAt: getNow()
    });
  }
  
  const inspection = {
    id: 'inspect-' + uuidv4(),
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    roomId: ticket.roomId,
    roomNumber: ticket.roomNumber,
    inspectorId: req.user.id,
    inspectorName: req.user.name,
    inspectorRole: req.user.role,
    result: 'passed',
    comment: comment || '',
    roomRestored: roomRestored,
    createdAt: getNow()
  };
  
  if (!data.inspections) data.inspections = [];
  data.inspections.push(inspection);
  
  data.tickets[ticketIndex].status = TICKET_STATUS.CLOSED;
  data.tickets[ticketIndex].closedAt = getNow();
  
  saveData(data);
  res.json(success({ 
    ticket: data.tickets[ticketIndex], 
    inspection,
    roomRestored 
  }, roomRestored ? '复查通过，工单已关闭，房间已恢复使用' : '复查通过，工单已关闭'));
});

app.post('/api/tickets/:id/inspect/fail', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.HOUSEKEEPING]), (req, res) => {
  const { comment } = req.body;
  
  if (!comment || !comment.trim()) {
    return res.status(400).json(error('请填写复查失败原因'));
  }
  
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const ticket = data.tickets[ticketIndex];
  
  if (ticket.status === 'closed') {
    return res.status(400).json(error('该工单已关闭，无法复查失败'));
  }
  
  if (ticket.status !== 'completed') {
    return res.status(400).json(error('只有已完成的工单才能复查失败'));
  }
  
  const existingPassedInspection = (data.inspections || []).find(
    i => i.ticketId === ticket.id && i.result === 'passed'
  );
  
  if (existingPassedInspection) {
    return res.status(400).json(error('该工单已通过复查，无法再标记为失败'));
  }
  
  data.tickets[ticketIndex].status = TICKET_STATUS.IN_PROGRESS;
  data.tickets[ticketIndex].completedAt = null;
  
  const roomIndex = data.rooms.findIndex(r => r.id === ticket.roomId);
  if (roomIndex !== -1) {
    data.rooms[roomIndex].status = ROOM_STATUS.DIRTY;
    data.rooms[roomIndex].notes = `复查未通过：${comment.trim()}`;
    data.rooms[roomIndex].updatedAt = getNow();
    
    data.roomStatusHistory.push({
      id: 'history-' + uuidv4(),
      roomId: ticket.roomId,
      roomNumber: ticket.roomNumber,
      fromStatus: 'inspection',
      toStatus: 'dirty',
      changedBy: req.user.id,
      changedByName: req.user.name,
      reason: `复查未通过：${comment.trim()}`,
      isOutOfServiceChange: false,
      createdAt: getNow()
    });
  }
  
  const inspection = {
    id: 'inspect-' + uuidv4(),
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    roomId: ticket.roomId,
    roomNumber: ticket.roomNumber,
    inspectorId: req.user.id,
    inspectorName: req.user.name,
    inspectorRole: req.user.role,
    result: 'failed',
    comment: comment.trim(),
    roomRestored: false,
    createdAt: getNow()
  };
  
  if (!data.inspections) data.inspections = [];
  data.inspections.push(inspection);
  
  const reassignComment = {
    id: 'comment-' + uuidv4(),
    userId: req.user.id,
    userName: req.user.name,
    content: `复查未通过：${comment.trim()}，请重新维修`,
    createdAt: getNow()
  };
  
  if (!data.tickets[ticketIndex].comments) {
    data.tickets[ticketIndex].comments = [];
  }
  data.tickets[ticketIndex].comments.push(reassignComment);
  
  saveData(data);
  res.json(success({ 
    ticket: data.tickets[ticketIndex], 
    inspection 
  }, '复查未通过，工单已重新开启'));
});

app.get('/api/inspections', ensureAuth, (req, res) => {
  const data = loadData();
  let inspections = data.inspections || [];
  
  const { ticketId, roomId, result } = req.query;
  
  if (ticketId) {
    inspections = inspections.filter(i => i.ticketId === ticketId);
  }
  if (roomId) {
    inspections = inspections.filter(i => i.roomId === roomId);
  }
  if (result) {
    inspections = inspections.filter(i => i.result === result);
  }
  
  inspections.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(success(inspections));
});

app.put('/api/tickets/:id/close', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.HOUSEKEEPING]), (req, res) => {
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  if (data.tickets[ticketIndex].status !== 'completed') {
    return res.status(400).json(error('只有已完成的工单才能关闭'));
  }
  
  data.tickets[ticketIndex].status = TICKET_STATUS.CLOSED;
  data.tickets[ticketIndex].closedAt = getNow();
  
  const roomIndex = data.rooms.findIndex(r => r.id === data.tickets[ticketIndex].roomId);
  if (roomIndex !== -1) {
    const activeTickets = data.tickets.filter(
      t => t.roomId === data.tickets[ticketIndex].roomId && 
           !['completed', 'closed', 'cancelled'].includes(t.status)
    );
    data.rooms[roomIndex].hasActiveTicket = activeTickets.length > 0;
    data.rooms[roomIndex].updatedAt = getNow();
  }
  
  saveData(data);
  res.json(success(data.tickets[ticketIndex], '工单已关闭'));
});

app.post('/api/tickets/:id/comments', ensureAuth, (req, res) => {
  const { content } = req.body;
  
  if (!content || !content.trim()) {
    return res.status(400).json(error('评论内容不能为空'));
  }
  
  const data = loadData();
  const ticketIndex = data.tickets.findIndex(t => t.id === req.params.id);
  
  if (ticketIndex === -1) {
    return res.status(404).json(error('工单不存在'));
  }
  
  const comment = {
    id: 'comment-' + uuidv4(),
    userId: req.user.id,
    userName: req.user.name,
    content: content.trim(),
    createdAt: getNow()
  };
  
  data.tickets[ticketIndex].comments.push(comment);
  saveData(data);
  
  res.json(success(comment, '评论已添加'));
});

app.get('/api/maintenance', ensureAuth, (req, res) => {
  const data = loadData();
  let maint = [...data.maintenance];
  
  if (req.user.role === ROLES.MAINTENANCE) {
    maint = maint.filter(m => m.engineerId === req.user.id);
  }
  
  const { status, roomId } = req.query;
  if (status) {
    maint = maint.filter(m => m.status === status);
  }
  if (roomId) {
    maint = maint.filter(m => m.roomId === roomId);
  }
  
  maint.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(success(maint));
});

app.get('/api/maintenance/:id', ensureAuth, (req, res) => {
  const data = loadData();
  const maint = data.maintenance.find(m => m.id === req.params.id);
  
  if (!maint) {
    return res.status(404).json(error('维修记录不存在'));
  }
  
  const ticket = data.tickets.find(t => t.id === maint.ticketId);
  res.json(success({ maintenance: maint, ticket }));
});

app.get('/api/spare-parts', ensureAuth, (req, res) => {
  const data = loadData();
  let parts = [...data.spareParts];
  
  const { category, lowStock } = req.query;
  if (category) {
    parts = parts.filter(p => p.category === category);
  }
  if (lowStock === 'true') {
    parts = parts.filter(p => p.isLowStock);
  }
  
  parts.sort((a, b) => {
    if (a.isLowStock !== b.isLowStock) return a.isLowStock ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  
  res.json(success(parts));
});

app.get('/api/spare-parts/:id', ensureAuth, (req, res) => {
  const data = loadData();
  const part = data.spareParts.find(p => p.id === req.params.id);
  
  if (!part) {
    return res.status(404).json(error('备件不存在'));
  }
  
  res.json(success(part));
});

app.post('/api/spare-parts', ensureAuth, requireRoles([ROLES.MANAGER]), (req, res) => {
  const { code, name, category, unit, stock, minStock, maxStock, unitPrice, supplier, supplierPhone, description } = req.body;
  
  if (!code || !name || !category || !unit) {
    return res.status(400).json(error('请填写必要信息'));
  }
  
  const data = loadData();
  
  if (data.spareParts.some(p => p.code === code)) {
    return res.status(400).json(error('备件编号已存在'));
  }
  
  const part = {
    id: 'part-' + uuidv4(),
    code,
    name,
    category,
    unit,
    stock: stock || 0,
    minStock: minStock || 0,
    maxStock: maxStock || 100,
    unitPrice: unitPrice || 0,
    supplier: supplier || '',
    supplierPhone: supplierPhone || '',
    description: description || '',
    isLowStock: (stock || 0) <= (minStock || 0),
    createdAt: getNow(),
    updatedAt: getNow()
  };
  
  data.spareParts.push(part);
  saveData(data);
  
  res.json(success(part, '备件添加成功'));
});

app.put('/api/spare-parts/:id/stock', ensureAuth, requireRoles([ROLES.MANAGER]), (req, res) => {
  const { quantity, reason } = req.body;
  
  if (quantity === undefined) {
    return res.status(400).json(error('请输入调整数量'));
  }
  
  const data = loadData();
  const partIndex = data.spareParts.findIndex(p => p.id === req.params.id);
  
  if (partIndex === -1) {
    return res.status(404).json(error('备件不存在'));
  }
  
  data.spareParts[partIndex].stock += quantity;
  data.spareParts[partIndex].isLowStock = data.spareParts[partIndex].stock <= data.spareParts[partIndex].minStock;
  data.spareParts[partIndex].updatedAt = getNow();
  
  saveData(data);
  res.json(success(data.spareParts[partIndex], '库存已调整'));
});

app.post('/api/evaluations', ensureAuth, requireRoles([ROLES.MANAGER, ROLES.HOUSEKEEPING, ROLES.FRONTDESK]), (req, res) => {
  const { ticketId, rating, timeliness, quality, attitude, comment } = req.body;
  
  if (!ticketId || !rating) {
    return res.status(400).json(error('请填写必要信息'));
  }
  
  const data = loadData();
  const ticket = data.tickets.find(t => t.id === ticketId);
  
  if (!ticket) {
    return res.status(404).json(error('工单不存在'));
  }
  
  if (ticket.status !== 'completed') {
    return res.status(400).json(error('只能对已完成的工单进行评价'));
  }
  
  if (data.evaluations.some(e => e.ticketId === ticketId)) {
    return res.status(400).json(error('该工单已评价过'));
  }
  
  const evaluation = {
    id: 'eval-' + uuidv4(),
    ticketId,
    ticketNumber: ticket.ticketNumber,
    evaluatorId: req.user.id,
    evaluatorName: req.user.name,
    evaluatorRole: req.user.role,
    engineerId: ticket.assignedTo,
    engineerName: ticket.assignedName,
    rating: parseInt(rating),
    timeliness: parseInt(timeliness) || parseInt(rating),
    quality: parseInt(quality) || parseInt(rating),
    attitude: parseInt(attitude) || parseInt(rating),
    comment: comment || '',
    createdAt: getNow()
  };
  
  data.evaluations.push(evaluation);
  saveData(data);
  
  res.json(success(evaluation, '评价提交成功'));
});

app.get('/api/evaluations', ensureAuth, (req, res) => {
  const data = loadData();
  let evals = [...data.evaluations];
  
  if (req.user.role === ROLES.MAINTENANCE) {
    evals = evals.filter(e => e.engineerId === req.user.id);
  }
  
  evals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(success(evals));
});

app.get('/api/dashboard/stats', ensureAuth, (req, res) => {
  const data = loadData();
  const now = new Date();
  
  const rooms = data.rooms;
  const tickets = data.tickets;
  
  const roomStats = {
    total: rooms.length,
    clean: rooms.filter(r => r.status === 'clean' && !r.isOutOfService).length,
    occupied: rooms.filter(r => r.status === 'occupied').length,
    dirty: rooms.filter(r => r.status === 'dirty').length,
    inspection: rooms.filter(r => r.status === 'inspection').length,
    outOfService: rooms.filter(r => r.isOutOfService).length
  };
  
  const activeTickets = tickets.filter(t => !['completed', 'closed', 'cancelled'].includes(t.status));
  const overdueTickets = activeTickets.filter(t => isOverdue(t.dueTime));
  
  const ticketStats = {
    total: tickets.length,
    pending: tickets.filter(t => t.status === 'pending').length,
    assigned: tickets.filter(t => t.status === 'assigned').length,
    inProgress: tickets.filter(t => t.status === 'in_progress').length,
    completed: tickets.filter(t => t.status === 'completed').length,
    closed: tickets.filter(t => t.status === 'closed').length,
    overdue: overdueTickets.length,
    active: activeTickets.length
  };
  
  const lowStockParts = data.spareParts.filter(p => p.isLowStock);
  
  res.json(success({
    roomStats,
    ticketStats,
    lowStockCount: lowStockParts.length,
    urgentTickets: activeTickets.filter(t => t.priority === 'urgent').length
  }));
});

app.get('/api/dashboard/overdue', ensureAuth, (req, res) => {
  const data = loadData();
  const now = new Date();
  
  const overdueTickets = data.tickets
    .filter(t => !['completed', 'closed', 'cancelled'].includes(t.status) && isOverdue(t.dueTime))
    .sort((a, b) => new Date(a.dueTime) - new Date(b.dueTime));
  
  res.json(success(overdueTickets));
});

app.get('/api/dashboard/urgent', ensureAuth, (req, res) => {
  const data = loadData();
  
  const urgentTickets = data.tickets
    .filter(t => !['completed', 'closed', 'cancelled'].includes(t.status) && t.priority === 'urgent')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  
  res.json(success(urgentTickets));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json(error('服务器内部错误'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`  酒店客房管理系统`);
  console.log(`  服务已启动: http://localhost:${PORT}`);
  console.log(`========================================`);
  console.log(`\n首次使用请执行: npm run seed 初始化数据`);
  console.log(`\n默认账号:`);
  console.log(`  店长:     manager / 123456`);
  console.log(`  前台:     frontdesk / 123456`);
  console.log(`  客房主管: housekeeper / 123456`);
  console.log(`  维修工:   engineer / 123456`);
  console.log(`            engineer2 / 123456`);
});
