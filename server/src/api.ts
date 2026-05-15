import express, { Request, Response } from 'express';
import { storage } from './storage';
import { OrderStatus, WaveStatus, TaskStatus, ShortageStatus, ReviewStatus, User } from './types';

const router = express.Router();

// 仪表板统计
router.get('/dashboard', (req: Request, res: Response) => {
  const orders = storage.getOrders();
  const tasks = storage.getPickingTasks();
  const shortages = storage.getShortages();
  const waves = storage.getWaves();

  const pendingOrders = orders.filter(o => o.status === OrderStatus.PENDING).length;
  const pickingOrders = orders.filter(o => o.status === OrderStatus.PICKING).length;
  const pickedOrders = orders.filter(o => o.status === OrderStatus.PICKED).length;
  const reviewedOrders = orders.filter(o => o.status === OrderStatus.REVIEWING).length;
  const packedOrders = orders.filter(o => o.status === OrderStatus.PACKED).length;
  const shippedOrders = orders.filter(o => o.status === OrderStatus.SHIPPED).length;
  const cancelledOrders = orders.filter(o => o.status === OrderStatus.CANCELLED).length;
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
      pickedOrders,
      reviewedOrders,
      packedOrders,
      shippedOrders,
      cancelledOrders,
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
  const { status } = req.query;
  const orders = storage.getOrders(status as string);
  res.json({ success: true, data: orders });
});

// 单个订单
router.get('/orders/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const order = storage.getOrderById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }
  res.json({ success: true, data: order });
});

// 创建订单
router.post('/orders', (req: Request, res: Response) => {
  try {
    const order = storage.addOrder(req.body);
    res.json({ success: true, data: order, message: '订单创建成功' });
  } catch (error) {
    res.status(400).json({ success: false, message: '订单创建失败' });
  }
});

// 波次列表
router.get('/waves', (req: Request, res: Response) => {
  const waves = storage.getWaves();
  res.json({ success: true, data: waves });
});

// 单个波次
router.get('/waves/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const wave = storage.getWaveById(id);
  if (!wave) {
    return res.status(404).json({ success: false, message: '波次不存在' });
  }
  const waveTasks = storage.getPickingTasksByWaveId(id);
  const orders = storage.getOrders().filter(o => wave.orderIds.includes(o.id));
  res.json({ success: true, data: { ...wave, tasks: waveTasks, orders } });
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

  const wave = storage.addWave({
    name: name || `波次${Date.now().toString().slice(-6)}`,
    orderIds: validOrderIds,
    remark: remark || '',
  });

  // 更新订单状态和波次ID
  validOrderIds.forEach(orderId => {
    storage.updateOrderStatus(orderId, OrderStatus.IN_WAVE);
    storage.updateOrderWaveId(orderId, wave.id);
  });

  res.json({ success: true, data: wave, message: '波次创建成功' });
});

// 开始拣货
router.post('/waves/:id/start', (req: Request, res: Response) => {
  const { id } = req.params;
  const { pickerId } = req.body;

  if (!pickerId) {
    return res.status(400).json({ success: false, message: '请选择拣货员' });
  }

  const wave = storage.getWaveById(id);
  if (!wave) {
    return res.status(404).json({ success: false, message: '波次不存在' });
  }

  if (wave.status !== WaveStatus.CREATED) {
    return res.status(400).json({ success: false, message: '波次状态不正确' });
  }

  const picker = storage.getUserById(pickerId);
  if (!picker) {
    return res.status(400).json({ success: false, message: '拣货员不存在' });
  }

  const orders = storage.getOrders().filter(o => wave.orderIds.includes(o.id));

  // 为每个商品创建拣货任务
  orders.forEach(order => {
    order.items.forEach(item => {
      storage.addPickingTask({
        waveId: id,
        orderId: order.id,
        orderNo: order.orderNo,
        sku: item.sku,
        skuName: item.skuName,
        location: item.location,
        quantity: item.quantity,
        pickerId,
        pickerName: picker.name,
      });
    });
    storage.updateOrderStatus(order.id, OrderStatus.PICKING);
  });

  storage.updateWave(id, {
    status: WaveStatus.PICKING,
    pickerId,
    pickerName: picker.name,
    startedAt: new Date().toISOString(),
  });

  res.json({ success: true, message: '开始拣货' });
});

// 完成波次拣货
router.post('/waves/:id/complete', (req: Request, res: Response) => {
  const { id } = req.params;
  const wave = storage.getWaveById(id);
  if (!wave) {
    return res.status(404).json({ success: false, message: '波次不存在' });
  }

  storage.updateWave(id, {
    status: WaveStatus.COMPLETED,
    completedAt: new Date().toISOString(),
  });

  res.json({ success: true, message: '波次完成' });
});

// 拣货任务列表
router.get('/picking-tasks', (req: Request, res: Response) => {
  const { status, pickerId, waveId } = req.query;
  const tasks = storage.getPickingTasks({
    status: status as string,
    pickerId: pickerId as string,
    waveId: waveId as string,
  });
  res.json({ success: true, data: tasks });
});

// 单个拣货任务
router.get('/picking-tasks/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const task = storage.getPickingTaskById(id);
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' });
  }
  res.json({ success: true, data: task });
});

// 开始任务拣货
router.post('/picking-tasks/:id/start', (req: Request, res: Response) => {
  const { id } = req.params;
  const task = storage.getPickingTaskById(id);
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' });
  }

  if (task.status !== TaskStatus.PENDING) {
    return res.status(400).json({ success: false, message: '任务状态不正确' });
  }

  storage.updatePickingTask(id, {
    status: TaskStatus.PICKING,
  });

  res.json({ success: true, message: '开始拣货' });
});

// 确认拣货完成
router.post('/picking-tasks/:id/complete', (req: Request, res: Response) => {
  const { id } = req.params;
  const { pickedQuantity } = req.body;

  const task = storage.getPickingTaskById(id);
  if (!task) {
    return res.status(404).json({ success: false, message: '任务不存在' });
  }

  if (task.status === TaskStatus.PICKED || task.status === TaskStatus.COMPLETED) {
    return res.status(400).json({ success: false, message: '任务已完成' });
  }

  const finalPickedQuantity = pickedQuantity ?? task.quantity;

  storage.updatePickingTask(id, {
    pickedQuantity: finalPickedQuantity,
    status: TaskStatus.PICKED,
    pickedAt: new Date().toISOString(),
  });

  // 检查波次是否所有任务都已完成
  const waveTasks = storage.getPickingTasksByWaveId(task.waveId);
  const allCompleted = waveTasks.every(t => 
    t.status === TaskStatus.PICKED || 
    t.status === TaskStatus.COMPLETED || 
    t.status === TaskStatus.SHORTAGE
  );

  if (allCompleted) {
    storage.updateWave(task.waveId, {
      status: WaveStatus.PICKED,
      completedAt: new Date().toISOString(),
    });

    // 更新订单状态
    const wave = storage.getWaveById(task.waveId);
    if (wave) {
      wave.orderIds.forEach(orderId => {
        storage.updateOrderStatus(orderId, OrderStatus.PICKED);
      });
    }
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

  const finalActualQty = actualQuantity ?? task.quantity - shortageQuantity ?? 0;
  const finalShortageQty = shortageQuantity ?? task.quantity - finalActualQty;

  const shortage = storage.addShortage({
    taskId: id,
    waveId: task.waveId,
    orderId: task.orderId,
    orderNo: task.orderNo,
    sku: task.sku,
    skuName: task.skuName,
    location: task.location,
    requiredQuantity: task.quantity,
    actualQuantity: finalActualQty,
    shortageQuantity: finalShortageQty,
    reporterId,
    reporterName,
    remark: remark || '',
  });

  storage.updatePickingTask(id, {
    pickedQuantity: finalActualQty,
    status: TaskStatus.SHORTAGE,
    pickedAt: new Date().toISOString(),
  });

  storage.updateOrderStatus(task.orderId, OrderStatus.EXCEPTION);

  res.json({ success: true, data: shortage, message: '缺货已上报' });
});

// 缺货列表
router.get('/shortages', (req: Request, res: Response) => {
  const { status } = req.query;
  const shortages = storage.getShortages(status as string);
  res.json({ success: true, data: shortages });
});

// 单个缺货记录
router.get('/shortages/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const shortage = storage.getShortageById(id);
  if (!shortage) {
    return res.status(404).json({ success: false, message: '缺货记录不存在' });
  }
  res.json({ success: true, data: shortage });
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
    resolvedAt: new Date().toISOString(),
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
  const allCompleted = waveTasks.every(t => 
    t.status === TaskStatus.COMPLETED || 
    t.status === TaskStatus.PICKED
  );

  if (allCompleted) {
    storage.updateWave(shortage.waveId, {
      status: WaveStatus.PICKED,
      completedAt: new Date().toISOString(),
    });
  }

  res.json({ success: true, message: '缺货已处理' });
});

// 复核记录列表
router.get('/reviews', (req: Request, res: Response) => {
  const reviews = storage.getReviews();
  res.json({ success: true, data: reviews });
});

// 单个复核记录
router.get('/reviews/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const review = storage.getReviewById(id);
  if (!review) {
    return res.status(404).json({ success: false, message: '复核记录不存在' });
  }
  res.json({ success: true, data: review });
});

// 创建复核记录
router.post('/reviews', (req: Request, res: Response) => {
  const { waveId, orderId, reviewerId, items, remark } = req.body;

  const reviewer = storage.getUserById(reviewerId);
  if (!reviewer) {
    return res.status(400).json({ success: false, message: '复核员不存在' });
  }

  const order = storage.getOrderById(orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  const reviewItems = items.map((item: { sku: string; skuName: string; expectedQuantity: number; actualQuantity: number }) => ({
    ...item,
    difference: item.expectedQuantity - item.actualQuantity,
  }));

  const review = storage.addReview({
    waveId,
    orderId,
    orderNo: order.orderNo,
    reviewerId,
    reviewerName: reviewer.name,
    items: reviewItems,
    remark: remark || '',
  });
  
  if (review.status === ReviewStatus.MATCHED) {
    storage.updateOrderStatus(orderId, OrderStatus.REVIEWING);
  } else {
    storage.updateOrderStatus(orderId, OrderStatus.EXCEPTION);
  }

  res.json({ 
    success: true, 
    data: review, 
    message: review.status === ReviewStatus.DISCREPANCY ? '存在差异' : '复核通过' 
  });
});

// 处理复核差异
router.post('/reviews/:id/resolve', (req: Request, res: Response) => {
  const { id } = req.params;
  const { handlerId, handlerName, solution, remark } = req.body;

  const review = storage.getReviewById(id);
  if (!review) {
    return res.status(404).json({ success: false, message: '复核记录不存在' });
  }

  // 更新复核记录状态
  storage.updateReview(id, {
    status: ReviewStatus.RESOLVED,
    remark: remark || review.remark,
  });

  // 根据解决方案更新订单状态
  if (solution === 'continue') {
    // 继续流程，更新为待打包状态
    storage.updateOrderStatus(review.orderId, OrderStatus.REVIEWING);
  } else if (solution === 'cancel' || solution === 'other') {
    // 取消订单或其他处理，更新为明确终态：已取消
    storage.updateOrderStatus(review.orderId, OrderStatus.CANCELLED);
  }

  res.json({ success: true, message: '差异已处理' });
});

// 更新订单状态
router.put('/orders/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  const order = storage.getOrderById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  storage.updateOrderStatus(id, status as OrderStatus);

  res.json({ success: true, message: '订单状态已更新' });
});

// 包裹列表
router.get('/packages', (req: Request, res: Response) => {
  const packages = storage.getPackages();
  res.json({ success: true, data: packages });
});

// 单个包裹
router.get('/packages/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const pkg = storage.getPackageById(id);
  if (!pkg) {
    return res.status(404).json({ success: false, message: '包裹不存在' });
  }
  res.json({ success: true, data: pkg });
});

// 创建包裹
router.post('/packages', (req: Request, res: Response) => {
  const { waveId, orderId, weight, items, packedBy, packedByName, trackingNo, logisticsCompany, remark } = req.body;

  const order = storage.getOrderById(orderId);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  const pkg = storage.addPackage({
    waveId,
    orderId,
    orderNo: order.orderNo,
    weight,
    items,
    packedBy,
    packedByName,
    trackingNo,
    logisticsCompany,
    remark,
  });

  storage.updateOrderStatus(orderId, OrderStatus.PACKED);

  // 检查波次是否所有订单都已处理完成（已打包、已出库或已取消）
  const wave = storage.getWaveById(waveId);
  if (wave) {
    const orders = storage.getOrders().filter(o => wave.orderIds.includes(o.id));
    const allCompleted = orders.every(o => 
      o.status === OrderStatus.PACKED || 
      o.status === OrderStatus.SHIPPED || 
      o.status === OrderStatus.CANCELLED
    );
    
    if (allCompleted) {
      storage.updateWave(waveId, {
        status: WaveStatus.COMPLETED,
        completedAt: new Date().toISOString(),
      });
    }
  }

  res.json({ success: true, data: pkg, message: '打包完成' });
});

// 订单出库
router.post('/orders/:id/ship', (req: Request, res: Response) => {
  const { id } = req.params;

  const order = storage.getOrderById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  if (order.status !== OrderStatus.PACKED) {
    return res.status(400).json({ success: false, message: '订单状态不正确，需先打包' });
  }

  storage.updateOrderStatus(id, OrderStatus.SHIPPED);

  res.json({ success: true, message: '出库完成' });
});

// 用户列表（按角色筛选）
router.get('/users', (req: Request, res: Response) => {
  const { role } = req.query;
  const users = storage.getUsers(role as string);
  const usersWithoutPassword = users.map(user => {
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as Omit<User, 'password'>;
  });
  res.json({ success: true, data: usersWithoutPassword });
});

// 单个用户
router.get('/users/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = storage.getUserById(id);
  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }
  const { password, ...userWithoutPassword } = user;
  res.json({ success: true, data: userWithoutPassword });
});

// 库位列表
router.get('/locations', (req: Request, res: Response) => {
  const locations = storage.getLocations();
  res.json({ success: true, data: locations });
});

// 单个库位
router.get('/locations/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const location = storage.getLocationById(id);
  if (!location) {
    return res.status(404).json({ success: false, message: '库位不存在' });
  }
  res.json({ success: true, data: location });
});

// 登录
router.post('/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  const user = storage.getUserByUsername(username);

  if (!user || user.password !== password) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, data: userWithoutPassword });
});

export default router;
