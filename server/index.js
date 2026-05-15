const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const db = require('./models/database');
const plansRouter = require('./routes/plans');
const hazardsRouter = require('./routes/hazards');
const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../public')));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

app.use('/api/plans', plansRouter);
app.use('/api/hazards', hazardsRouter);
app.use('/api/users', usersRouter);

app.get('/api/health', (req, res) => {
  const overdueCount = db.checkOverdue();
  res.json({ 
    success: true, 
    message: '服务运行正常',
    timestamp: new Date().toISOString(),
    overdueUpdated: overdueCount
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    success: false, 
    message: '服务器内部错误',
    error: err.message 
  });
});

db.checkOverdue();

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🏗️  施工现场安全巡查系统已启动                               ║
║                                                               ║
║   📡 服务地址: http://localhost:${PORT}                          ║
║                                                               ║
║   📚 API 接口:                                                ║
║      - GET    /api/health          - 健康检查                 ║
║      - GET    /api/plans           - 巡查计划列表             ║
║      - POST   /api/plans           - 创建巡查计划             ║
║      - GET    /api/hazards         - 隐患列表                 ║
║      - POST   /api/hazards         - 上报隐患                 ║
║      - POST   /api/hazards/:id/rectify - 提交整改             ║
║      - POST   /api/hazards/:id/review  - 复验                 ║
║      - GET    /api/users           - 用户列表                 ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});
