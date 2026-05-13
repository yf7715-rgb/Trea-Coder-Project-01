const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
    if (!fs.existsSync(DATA_FILE)) {
        return initializeData();
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function initializeData() {
    const now = new Date().toISOString();
    const data = {
        registrations: [
            {
                id: 'reg-001',
                passengerName: '张三',
                passengerPhone: '13800138001',
                passengerEmail: 'zhangsan@example.com',
                flightNumber: 'MU5101',
                flightDate: '2026-05-10',
                departureCity: '北京',
                arrivalCity: '上海',
                baggageTag: 'MU8765432100',
                baggageType: '托运',
                baggageColor: '黑色',
                baggageMaterial: '硬壳',
                baggageSize: '28寸',
                baggageBrand: 'Samsonite',
                baggageFeatures: '有拉杆、四轮、侧面有红色标签',
                contents: '衣物、电子设备、文件',
                estimatedValue: 8000,
                registrationDate: '2026-05-10T15:30:00Z',
                status: 'matching',
                location: '浦东机场T1',
                notes: '旅客情绪较急躁',
                handler: '李服务台',
                createdAt: now,
                updatedAt: now
            },
            {
                id: 'reg-002',
                passengerName: '李四',
                passengerPhone: '13900139002',
                passengerEmail: 'lisi@example.com',
                flightNumber: 'CA1234',
                flightDate: '2026-05-11',
                departureCity: '广州',
                arrivalCity: '北京',
                baggageTag: 'CA1122334455',
                baggageType: '托运',
                baggageColor: '蓝色',
                baggageMaterial: '布面',
                baggageSize: '24寸',
                baggageBrand: 'Diplomat',
                baggageFeatures: '有行李带、正面有品牌logo',
                contents: '衣物、洗漱用品',
                estimatedValue: 3500,
                registrationDate: '2026-05-11T09:45:00Z',
                status: 'found',
                location: '首都机场T3',
                notes: '',
                handler: '王查询员',
                createdAt: now,
                updatedAt: now
            },
            {
                id: 'reg-003',
                passengerName: '王五',
                passengerPhone: '13700137003',
                passengerEmail: 'wangwu@example.com',
                flightNumber: 'HU7890',
                flightDate: '2026-05-09',
                departureCity: '深圳',
                arrivalCity: '杭州',
                baggageTag: 'HU9988776655',
                baggageType: '托运',
                baggageColor: '银色',
                baggageMaterial: '硬壳',
                baggageSize: '26寸',
                baggageBrand: 'Rimowa',
                baggageFeatures: '有划痕、顶部有姓名牌',
                contents: '商务文件、礼品',
                estimatedValue: 12000,
                registrationDate: '2026-05-09T20:15:00Z',
                status: 'claiming',
                location: '萧山机场T2',
                notes: '商务旅客，需要快速处理',
                handler: '张查询员',
                createdAt: now,
                updatedAt: now
            }
        ],
        tasks: [
            {
                id: 'task-001',
                registrationId: 'reg-001',
                type: 'search',
                title: '查找黑色Samsonite行李箱',
                description: '在浦东机场T1行李区查找黑色Samsonite 28寸硬壳行李箱',
                assignee: '王查询员',
                status: 'in_progress',
                priority: 'high',
                dueDate: '2026-05-13',
                notes: '重点检查超时行李区',
                createdAt: now,
                updatedAt: now
            },
            {
                id: 'task-002',
                registrationId: 'reg-003',
                type: 'delivery',
                title: '安排行李配送',
                description: '确认旅客地址，安排行李配送至杭州市西湖区',
                assignee: '李客服',
                status: 'pending',
                priority: 'medium',
                dueDate: '2026-05-14',
                notes: '',
                createdAt: now,
                updatedAt: now
            }
        ],
        matches: [
            {
                id: 'match-001',
                registrationId: 'reg-001',
                foundItem: {
                    id: 'found-001',
                    location: '浦东机场T1行李转盘3',
                    foundDate: '2026-05-12',
                    color: '黑色',
                    material: '硬壳',
                    size: '28寸',
                    tagNumber: 'MU8765432100'
                },
                matchScore: 95,
                status: 'confirmed',
                matchedBy: '王查询员',
                matchedAt: '2026-05-12T10:30:00Z'
            },
            {
                id: 'match-002',
                registrationId: 'reg-003',
                foundItem: {
                    id: 'found-002',
                    location: '深圳机场T3失物招领处',
                    foundDate: '2026-05-10',
                    color: '银色',
                    material: '硬壳',
                    size: '26寸',
                    tagNumber: 'HU9988776655'
                },
                matchScore: 88,
                status: 'pending',
                matchedBy: '张查询员',
                matchedAt: '2026-05-11T14:20:00Z'
            }
        ],
        claims: [
            {
                id: 'claim-001',
                registrationId: 'reg-002',
                claimantName: '李四',
                amount: 3500,
                status: 'approved',
                paymentMethod: '银行转账',
                bankName: '中国工商银行',
                accountNumber: '****8888',
                approvedBy: '陈理赔',
                approvedDate: '2026-05-12',
                notes: '行李确认无法找回，按估值全额赔付',
                createdAt: now,
                updatedAt: now
            }
        ],
        notifications: [
            {
                id: 'notif-001',
                registrationId: 'reg-002',
                type: 'claim_approved',
                recipient: '李四',
                recipientPhone: '13900139002',
                message: '您的行李赔付申请已批准，赔付金额3500元，将于3个工作日内到账。',
                status: 'sent',
                sentAt: '2026-05-12T11:00:00Z',
                createdAt: now
            }
        ]
    };
    saveData(data);
    return data;
}

app.get('/api/stats', (req, res) => {
    const data = loadData();
    const stats = {
        totalRegistrations: data.registrations.length,
        pending: data.registrations.filter(r => r.status === 'pending').length,
        searching: data.registrations.filter(r => r.status === 'searching' || r.status === 'matching').length,
        found: data.registrations.filter(r => r.status === 'found').length,
        claiming: data.registrations.filter(r => r.status === 'claiming').length,
        closed: data.registrations.filter(r => r.status === 'closed').length,
        totalClaims: data.claims.length,
        pendingClaims: data.claims.filter(c => c.status === 'pending').length,
        approvedClaims: data.claims.filter(c => c.status === 'approved').length
    };
    res.json(stats);
});

app.get('/api/registrations', (req, res) => {
    const data = loadData();
    let result = [...data.registrations];
    
    const { status, search, flightNumber, baggageTag } = req.query;
    
    if (status) {
        result = result.filter(r => r.status === status);
    }
    if (search) {
        const s = search.toLowerCase();
        result = result.filter(r => 
            r.passengerName.toLowerCase().includes(s) ||
            r.flightNumber.toLowerCase().includes(s) ||
            r.baggageTag.toLowerCase().includes(s)
        );
    }
    if (flightNumber) {
        result = result.filter(r => r.flightNumber.includes(flightNumber));
    }
    if (baggageTag) {
        result = result.filter(r => r.baggageTag.includes(baggageTag));
    }
    
    res.json(result);
});

app.get('/api/registrations/:id', (req, res) => {
    const data = loadData();
    const registration = data.registrations.find(r => r.id === req.params.id);
    if (!registration) {
        return res.status(404).json({ error: '登记记录不存在' });
    }
    res.json(registration);
});

app.post('/api/registrations', (req, res) => {
    const data = loadData();
    const now = new Date().toISOString();
    const newRegistration = {
        id: 'reg-' + uuidv4().substring(0, 8),
        ...req.body,
        status: 'pending',
        registrationDate: now,
        createdAt: now,
        updatedAt: now
    };
    data.registrations.unshift(newRegistration);
    saveData(data);
    res.status(201).json(newRegistration);
});

app.put('/api/registrations/:id', (req, res) => {
    const data = loadData();
    const index = data.registrations.findIndex(r => r.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: '登记记录不存在' });
    }
    data.registrations[index] = {
        ...data.registrations[index],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    saveData(data);
    res.json(data.registrations[index]);
});

app.put('/api/registrations/:id/status', (req, res) => {
    const data = loadData();
    const { status } = req.body;
    const registration = data.registrations.find(r => r.id === req.params.id);
    if (!registration) {
        return res.status(404).json({ error: '登记记录不存在' });
    }
    registration.status = status;
    registration.updatedAt = new Date().toISOString();
    saveData(data);
    res.json(registration);
});

app.get('/api/tasks', (req, res) => {
    const data = loadData();
    let result = [...data.tasks];
    
    const { status, assignee, registrationId } = req.query;
    
    if (status) {
        result = result.filter(t => t.status === status);
    }
    if (assignee) {
        result = result.filter(t => t.assignee.includes(assignee));
    }
    if (registrationId) {
        result = result.filter(t => t.registrationId === registrationId);
    }
    
    res.json(result);
});

app.get('/api/tasks/:id', (req, res) => {
    const data = loadData();
    const task = data.tasks.find(t => t.id === req.params.id);
    if (!task) {
        return res.status(404).json({ error: '任务不存在' });
    }
    res.json(task);
});

app.post('/api/tasks', (req, res) => {
    const data = loadData();
    const now = new Date().toISOString();
    const newTask = {
        id: 'task-' + uuidv4().substring(0, 8),
        ...req.body,
        status: req.body.status || 'pending',
        createdAt: now,
        updatedAt: now
    };
    data.tasks.unshift(newTask);
    saveData(data);
    res.status(201).json(newTask);
});

app.put('/api/tasks/:id', (req, res) => {
    const data = loadData();
    const index = data.tasks.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: '任务不存在' });
    }
    data.tasks[index] = {
        ...data.tasks[index],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    saveData(data);
    res.json(data.tasks[index]);
});

app.put('/api/tasks/:id/status', (req, res) => {
    const data = loadData();
    const { status } = req.body;
    const task = data.tasks.find(t => t.id === req.params.id);
    if (!task) {
        return res.status(404).json({ error: '任务不存在' });
    }
    task.status = status;
    task.updatedAt = new Date().toISOString();
    saveData(data);
    res.json(task);
});

app.get('/api/matches', (req, res) => {
    const data = loadData();
    let result = [...data.matches];
    
    const { status, registrationId } = req.query;
    
    if (status) {
        result = result.filter(m => m.status === status);
    }
    if (registrationId) {
        result = result.filter(m => m.registrationId === registrationId);
    }
    
    res.json(result);
});

app.get('/api/matches/:id', (req, res) => {
    const data = loadData();
    const match = data.matches.find(m => m.id === req.params.id);
    if (!match) {
        return res.status(404).json({ error: '匹配记录不存在' });
    }
    res.json(match);
});

app.put('/api/matches/:id/status', (req, res) => {
    const data = loadData();
    const { status } = req.body;
    const match = data.matches.find(m => m.id === req.params.id);
    if (!match) {
        return res.status(404).json({ error: '匹配记录不存在' });
    }
    match.status = status;
    saveData(data);
    res.json(match);
});

app.get('/api/claims', (req, res) => {
    const data = loadData();
    let result = [...data.claims];
    
    const { status, registrationId } = req.query;
    
    if (status) {
        result = result.filter(c => c.status === status);
    }
    if (registrationId) {
        result = result.filter(c => c.registrationId === registrationId);
    }
    
    res.json(result);
});

app.get('/api/claims/:id', (req, res) => {
    const data = loadData();
    const claim = data.claims.find(c => c.id === req.params.id);
    if (!claim) {
        return res.status(404).json({ error: '赔付记录不存在' });
    }
    res.json(claim);
});

app.post('/api/claims', (req, res) => {
    const data = loadData();
    const now = new Date().toISOString();
    const newClaim = {
        id: 'claim-' + uuidv4().substring(0, 8),
        ...req.body,
        status: req.body.status || 'pending',
        createdAt: now,
        updatedAt: now
    };
    data.claims.unshift(newClaim);
    saveData(data);
    res.status(201).json(newClaim);
});

app.put('/api/claims/:id', (req, res) => {
    const data = loadData();
    const index = data.claims.findIndex(c => c.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ error: '赔付记录不存在' });
    }
    data.claims[index] = {
        ...data.claims[index],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    saveData(data);
    res.json(data.claims[index]);
});

app.get('/api/notifications', (req, res) => {
    const data = loadData();
    res.json(data.notifications);
});

app.post('/api/notifications', (req, res) => {
    const data = loadData();
    const now = new Date().toISOString();
    const newNotification = {
        id: 'notif-' + uuidv4().substring(0, 8),
        ...req.body,
        status: 'sent',
        sentAt: now,
        createdAt: now
    };
    data.notifications.unshift(newNotification);
    saveData(data);
    res.status(201).json(newNotification);
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`机场遗失行李协同系统运行于 http://localhost:${PORT}`);
});
