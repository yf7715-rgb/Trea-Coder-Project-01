import express, { Request, Response } from 'express';
import { storage } from './storage';
import { Order, OrderStatus, Wave, WaveStatus, WaveOrder, PickingTask, TaskStatus, ShortageRecord, ShortageStatus, ReviewRecord, ReviewStatus, Package, PackageItem } from './types';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// 仪表板统计
router.get('/dashboard', (req: Request, res: Response) => {
  const orders = storage.getOrders();
  const tasks = storage.getPickingTasks();
  const shortages = storage.getShortages();
  const waves = storage.getWaves();

  const pendingOrders = orders.filter(o => o.status === OrderStatus.PENDING).length;
  const pickingOrders = orders.filter(o => o.status === OrderStatus.PICKING).length;
  const completedOrders = orders.filter(o => o.status === OrderStatus.COMPLETED).length;
  const exceptionOrders = orders.filter(o => o.status === OrderStatus.EXCEPTION).length;
  const pendingTasks = tasks.filter(t => t.status === TaskStatus.PENDING).length;
  const pickingTasks = tasks.filter(t => t.status === TaskStatus.PICKING).length;
  const openShortages = shortages.filter(s => s.status === ShortageStatus.REPORTED).length;
  const activeWaves = waves.filter(w => w.status === WaveStatus.PICKING).length;

  res.json({
    success: true,
    data: {
      pendingOrders,
      pickingOrders,
      completedOrders,
      exceptionOrders,
      pendingTasks,
      pickingTasks,
      openShortages,
      activeWaves,
      totalOrders: orders.length,
      totalWaves: waves.length,
    },
  });
});

// 订单列表
router.get('/orders', (req: Request, res: Response) => {
  const orders = storage.getOrders();
  res.json({ success: true, data: orders });
});

// 波次列表
router.get('/waves', (req: Request, res: Response) => {
  const waves = storage.getWaves();
  res.json({ success: true, data: waves });
});

// 创建波次
router.post('/waves', (req: Request, res: Response) => {
  const { orderIds, name, remark } = req.body;
  
  if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
    return res.status(400).json({ success: false, message: '请选择订单' });
  }

  const orders = storage.getOrders();
  const validOrderIds = orderIds.filter(orderId => {
    const order = orders.find(o => o.id === orderId);
    return order && order.status === OrderStatus.PENDING;
  });

  if (validOrderIds.length === 0) {
    return res.status(400).json({ success: false, message: '没有有效的待处理订单' });
  }

  const waveId = uuidv4();
  const wave: Wave = {
    id: waveId,
    code: `B${Date.now().toString().slice(-6)}`,
    name: name || `波次${Date.now().toString().slice(-6)}`,
    status: WaveStatus.PENDING,
    orderCount: validOrderIds.length,
    totalQuantity: 0,
    pickedQuantity: 0,
    pickerId: null,
    pickerName: null,
    remark: remark || '',
    createdAt: new Date().toISOString(),
    startedAt: null,
    completedAt: null,
  };

  storage.addWave(wave);

  validOrderIds.forEach(orderId => {
    const waveOrder: WaveOrder = {
      id: uuidv4(),
      waveId,
      orderId,
      status: WaveStatus.PENDING,
      createdAt: new Date().toISOString(),
    };
    storage.addWaveOrder(waveOrder);
    storage.updateOrderStatus(orderId, OrderStatus.PENDING);
  });

  res.json({ success: true, data: wave, message: '波次创建成功' });
});

// 开始拣货
router.post('/waves/:id/start', (req: Request, res: Response) => {
  const { id } = req.params;
  const { pickerId, pickerName } = req.body;

  if (!pickerId || !pickerName) {
    return res.status(400).json({ success: false, message: '请选择拣货员' });
  }

  const wave = storage.getWaveById(id);
  if (!wave) {
    return res.status(404).json({ success: false, message: '波次不存在' });
  }

  if (wave.status !== WaveStatus.PENDING) {
    return res.status(400).json({ success: false, message: '波次状态不正确' });
  }

  const waveOrders = storage.getWaveOrdersByWaveId(id);
  const orderIds = waveOrders.map(wo => wo.orderId);
  const orders = storage.getOrders().filter(o => orderIds.includes(o.id));

  // 为每个商品创建拣货任务
  let totalQuantity = 0;
  orders.forEach(order => {
    order.items.forEach(item => {
      const task: PickingTask = {
        id: uuidv4(),
        waveId: id,
        orderId: order.id,
        orderNo: order.orderNo,
        sku: item.sku,
        skuName: item.skuName,
        location: item.location,
        quantity: item.quantity,
        pickedQuantity: 0,
        status: TaskStatus.PENDING,
        pickerId,
        pickerName,
        createdAt: new Date().toISOString(),
        startedAt: null,
        completedAt: null,
      };
      storage.addPickingTask(task);
      totalQuantity += item.quantity;
    });
    storage.updateOrderStatus(order.id, OrderStatus.PICKING);
  });

  storage.updateWave(id, {
    status: WaveStatus.PICKING,
    pickerId,
    pickerName,
    totalQuantity,
    startedAt: new Date().toISOString(),
  });

  waveOrders.forEach(wo => {
    storage.updateWaveOrderStatus(wo.id, WaveStatus.PICKING);
  });

  res.json({ success: true, message: '开始拣货' });
});

// 拣货任务列表
router.get('/picking-tasks', (req: Request, res: Response) => {
  const { status, pickerId } = req.query;
  let tasks = storage.getPickingTasks();

  if (status) {
    tasks = tasks.filter(t => t.status === status);
  }
  if (pickerId) {
    tasks = tasks.filter(t => t.pickerId === pickerId);
  }

  res.json({ success: true, data: tasks });
});

// 确认拣货
router.post('/picking-tasks/:id/complete', (req: Request, res: Response) => {
  const { id } = req.params;
  const { pickedQuantity } = req.body;

  const task = storage.getPickingTaskById(id);
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' });
  }

  if (task.status === TaskStatus.COMPLETED) {
    return res.status(400).json({ success: false, message: '任务已完成' });
  }

  storage.updatePickingTask(id, {
    pickedQuantity: pickedQuantity || task.quantity,
    status: TaskStatus.COMPLETED,
    completedAt: new Date().toISOString(),
  });

  // 检查波次是否所有任务都已完成
  const waveTasks = storage.getPickingTasksByWaveId(task.waveId);
  const allCompleted = waveTasks.every(t => t.status === TaskStatus.COMPLETED);
  if (allCompleted) {
    storage.updateWave(task.waveId, {
      status: WaveStatus.PICKED,
      pickedQuantity: waveTasks.reduce((sum, t) => sum + t.pickedQuantity, 0),
      completedAt: new Date().toISOString(),
    });

    // 更新订单状态
    const waveOrders = storage.getWaveOrdersByWaveId(task.waveId);
    waveOrders.forEach(wo => {
      storage.updateOrderStatus(wo.orderId, OrderStatus.PICKED);
      storage.updateWaveOrderStatus(wo.id, WaveStatus.PICKED);
    });
  }

  res.json({ success: true, message: '拣货完成' });
});

// 上报缺货
router.post('/picking-tasks/:id/shortage', (req: Request, res: Response) => {
  const { id } = req.params;
  const { actualQuantity, shortageQuantity, remark, reporterId, reporterName } = req.body;

  const task = storage.getPickingTaskById(id);
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' });
  }

  const shortage: ShortageRecord = {
    id: uuidv4(),
    taskId: id,
    waveId: task.waveId,
    orderId: task.orderId,
    orderNo: task.orderNo,
    sku: task.sku,
    skuName: task.skuName,
    location: task.location,
    requiredQuantity: task.quantity,
    actualQuantity: actualQuantity || task.quantity - shortageQuantity,
    shortageQuantity: shortageQuantity || task.quantity - actualQuantity,
    status: ShortageStatus.REPORTED,
    reporterId,
    reporterName,
    handlerId: null,
    handlerName: null,
    solution: null,
    remark: remark || '',
    createdAt: new Date().toISOString(),
    handledAt: null,
  };

  storage.addShortage(shortage);
  storage.updatePickingTask(id, {
    pickedQuantity: actualQuantity || task.quantity - shortageQuantity,
    status: TaskStatus.SHORTAGE,
    completedAt: new Date().toISOString(),
  });

  storage.updateOrderStatus(task.orderId, OrderStatus.EXCEPTION);

  res.json({ success: true, data: shortage, message: '缺货已上报' });
});

// 缺货列表
router.get('/shortages', (req: Request, res: Response) => {
  const { status } = req.query;
  let shortages = storage.getShortages();

  if (status) {
    shortages = shortages.filter(s => s.status === status);
  }

  res.json({ success: true, data: shortages });
});

// 处理缺货
router.post('/shortages/:id/resolve', (req: Request, res: Response) => {
  const { id } = req.params;
  const { solution, handlerId, handlerName, remark } = req.body;

  const shortage = storage.getShortageById(id);
  if (!shortage) {
    return res.status(404).json({ success: false, message: '缺货记录不存在' });
  }

  storage.updateShortage(id, {
    status: ShortageStatus.RESOLVED,
    solution,
    handlerId,
    handlerName,
    remark,
    handledAt: new Date().toISOString(),
  });

  // 更新任务状态
  storage.updatePickingTask(shortage.taskId, {
    status: TaskStatus.COMPLETED,
  });

  // 检查订单是否还有缺货
  const orderShortages = storage.getShortagesByOrderId(shortage.orderId);
  const hasOtherShortages = orderShortages.some(s => s.status === ShortageStatus.REPORTED);
  
  if (!hasOtherShortages) {
    storage.updateOrderStatus(shortage.orderId, OrderStatus.PICKED);
  }

  // 检查波次是否所有任务都已完成
  const waveTasks = storage.getPickingTasksByWaveId(shortage.waveId);
  const allCompleted = waveTasks.every(t => t.status === TaskStatus.COMPLETED);
  if (allCompleted) {
    storage.updateWave(shortage.waveId, {
      status: WaveStatus.PICKED,
      pickedQuantity: waveTasks.reduce((sum, t) => sum + t.pickedQuantity, 0),
      completedAt: new Date().toISOString(),
    });
  }

  res.json({ success: true, message: '缺货已处理' });
});

// 用户列表（按角色筛选）
router.get('/users', (req: Request, res: Response) => {
  const { role } = req.query;
  let users = storage.getUsers();

  if (role) {
    users = users.filter(u => u.role === role);
  }

  res.json({ success: true, data: users });
});

// 复核记录列表
router.get('/reviews', (req: Request, res: Response) => {
  const reviews = storage.getReviews();
  res.json({ success: true, data: reviews });
});

// 创建复核记录
router.post('/reviews', (req: Request, res: Response) => {
  const { waveId, orderId, reviewerId, items, remark } = req.body;

  const hasDiscrepancy = items.some((item: { actualQuantity: number; expectedQuantity: number }) => 
    item.actualQuantity !== item.expectedQuantity
  );

  const review: ReviewRecord = {
    id: uuidv4(),
    waveId,
    orderId,
    reviewerId,
    items,
    status: hasDiscrepancy ? ReviewStatus.DISCREPANCY : ReviewStatus.MATCHED,
    remark: remark || '',
    createdAt: new Date().toISOString(),
  };

  storage.addReview(review);
  
  if (!hasDiscrepancy) {
    storage.updateOrderStatus(orderId, OrderStatus.REVIEWED);
  } else {
    storage.updateOrderStatus(orderId, OrderStatus.EXCEPTION);
  }

  res.json({ 
    success: true, 
    data: review, 
    message: hasDiscrepancy ? '存在差异' : '复核通过' 
  });
});

// 包裹列表
router.get('/packages', (req: Request, res: Response) => {
  const packages = storage.getPackages();
  res.json({ success: true, data: packages });
});

// 创建包裹
router.post('/packages', (req: Request, res: Response) => {
  const { waveId, orderId, weight, items, packedBy, trackingNo, logisticsCompany, remark } = req.body;

  const order = storage.getOrderById(orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  const packageItems: PackageItem[] = items.map((item: { sku: string; skuName: string; quantity: number }) => ({
    id: uuidv4(),
    ...item,
  }));

  const pkg: Package = {
    id: uuidv4(),
    waveId,
    orderId,
    orderNo: order.orderNo,
    weight,
    items: packageItems,
    packedBy,
    trackingNo,
    logisticsCompany,
    remark,
    createdAt: new Date().toISOString(),
  };

  storage.addPackage(pkg);
  storage.updateOrderStatus(orderId, OrderStatus.COMPLETED);

  // 检查波次是否所有订单都已完成
  const waveOrders = storage.getWaveOrdersByWaveId(waveId);
  const waveOrderIds = waveOrders.map(wo => wo.orderId);
  const orders = storage.getOrders().filter(o => waveOrderIds.includes(o.id));
  const allCompleted = orders.every(o => o.status === OrderStatus.COMPLETED);
  
  if (allCompleted) {
    storage.updateWave(waveId, {
      status: WaveStatus.COMPLETED,
      completedAt: new Date().toISOString(),
    });
  }

  res.json({ success: true, data: pkg, message: '打包出库完成' });
});

// 登录
router.post('/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  // 简单的验证，实际项目中应该使用加密和更安全的验证方式
  const users = storage.getUsers();
  const user = users.find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, data: userWithoutPassword });
});

export default router;
