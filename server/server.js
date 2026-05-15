const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { initDatabase } = require('./database');

const authRoutes = require('./routes/auth');
const vaccineRoutes = require('./routes/vaccines');
const batchRoutes = require('./routes/batches');
const appointmentRoutes = require('./routes/appointments');
const inoculationRoutes = require('./routes/inoculations');
const damageRoutes = require('./routes/damages');
const transferRoutes = require('./routes/transfers');
const coldChainRoutes = require('./routes/coldChain');
const systemRoutes = require('./routes/system');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/vaccines', vaccineRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/inoculations', inoculationRoutes);
app.use('/api/damages', damageRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/cold-chain', coldChainRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '疫苗库存管理系统运行正常' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

async function startServer() {
  try {
    await initDatabase();
    console.log('数据库初始化完成');
    
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log('API 文档: http://localhost:3000/api/health');
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
}

startServer();
