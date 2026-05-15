import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from './database';
import {
  Order,
  Wave,
  PickingTask,
  ShortageRecord,
  ReviewRecord,
  Package,
  OrderStatus,
  WaveStatus,
  TaskStatus,
  ShortageStatus,
  ReviewStatus,
  ApiResponse
} from './types';

const router = Router();

const createResponse = <T>(success: boolean, data?: T, message?: string, error?: string): ApiResponse<T> => ({
  success,
  data,
  message,
  error
});

router.get('/orders', (req: Request, res: Response) => {
  const { status, waveId } = req.query;
  let orders = db.getOrders();
  
  if (status) {
    orders = orders.filter(o => o.status === status);
  }
  if (waveId) {
    orders = orders.filter(o => o.waveId === waveId);
  }
  
  res.json(createResponse(true, orders));
});

router.get('/orders/:id', (req: Request, res: Response) => {
  const order = db.getOrderById(req.params.id);
  if (!order) {
    return res.status(404).json(createResponse(false, undefined, '订单不存在'));
  }
  res.json(createResponse(true, order));
});

router.post('/orders', (req: Request, res: Response) => {
  const now = new Date().toISOString();
  const order: Order = {
    id: uuidv4(),
    ...req.body,
    status: OrderStatus.PENDING,
    createdAt: now,
    updatedAt: now,
    items: req.body.items?.map((item: any) => ({
      ...item,
      id: uuidv4(),
      pickedQuantity: 0
    })) || []
  };
  const newOrder = db.addOrder(order);
  res.json(createResponse(true, newOrder, '订单创建成功'));
});

router.get('/waves', (req: Request, res: Response) => {
  const { status } = req.query;
  let waves = db.getWaves();
  
  if (status) {
    waves = waves.filter(w => w.status === status);
  }
  
  res.json(createResponse(true, waves));
});

router.get('/waves/:id', (req: Request, res: Response) => {
  const wave = db.getWaveById(req.params.id);
  if (!wave) {
    return res.status(404).json(createResponse(false, undefined, '波次不存在'));
  }
  const tasks = db.getTasksByWaveId(wave.id);
  const orders = db.getOrders().filter(o => wave.orderIds.includes(o.id));
  res.json(createResponse(true, { ...wave, tasks, orders }));
});

router.post('/waves', (req: Request, res: Response) => {
  const { orderIds, name, remark } = req.body;
  
  if (!orderIds || orderIds.length === 0) {
    return res.status(400).json(createResponse(false, undefined, '请选择订单'));
  }

  const invalidOrders = orderIds.filter((id: string) => {
    const order = db.getOrderById(id);
    return !order || order.status !== OrderStatus.PENDING;
  });

  if (invalidOrders.length > 0) {
    return res.status(400).json(createResponse(false, undefined, '包含无效或已处理的订单'));
  }

  const now = new Date().toISOString();
  const waveNo = `WAVE${Date.now().toString().slice(-8)}`;
  
  const wave: Wave = {
    id: uuidv4(),
    waveNo,
    name: name || waveNo,
    orderIds,
    status: WaveStatus.CREATED,
    createdAt: now,
    remark
  };

  const newWave = db.addWave(wave);

  orderIds.forEach((orderId: string) => {
    const order = db.getOrderById(orderId);
    if (order) {
      db.updateOrder(orderId, { waveId: newWave.id, status: OrderStatus.IN_WAVE });
      
      order.items.forEach(item => {
        const task: PickingTask = {
          id: uuidv4(),
          waveId: newWave.id,
          orderId: order.id,
          orderNo: order.orderNo,
          sku: item.sku,
          skuName: item.skuName,
          location: item.location,
          quantity: item.quantity,
          pickedQuantity: 0,
          status: TaskStatus.PENDING,
          createdAt: now
        };
        db.addTask(task);
      });
    }
  });

  res.json(createResponse(true, newWave, '波次创建成功'));
});

router.post('/waves/:id/start', (req: Request, res: Response) => {
  const { pickerId } = req.body;
  const wave = db.getWaveById(req.params.id);
  
  if (!wave) {
    return res.status(404).json(createResponse(false, undefined, '波次不存在'));
  }
  
  if (wave.status !== WaveStatus.CREATED) {
    return res.status(400).json(createResponse(false, undefined, '波次状态不正确'));
  }

  const picker = db.getUserById(pickerId);
  if (!picker) {
    return res.status(400).json(createResponse(false, undefined, '拣货员不存在'));
  }

  const now = new Date().toISOString();
  const updatedWave = db.updateWave(wave.id, {
    status: WaveStatus.PICKING,
    pickerId,
    pickerName: picker.name,
    startedAt: now
  });

  const tasks = db.getTasksByWaveId(wave.id);
  tasks.forEach(task => {
    db.updateTask(task.id, {
      status: TaskStatus.PICKING,
      pickerId,
      pickerName: picker.name
    });
  });

  wave.orderIds.forEach(orderId => {
    db.updateOrder(orderId, { status: OrderStatus.PICKING });
  });

  res.json(createResponse(true, updatedWave, '波次开始拣货'));
});

router.get('/tasks', (req: Request, res: Response) => {
  const { waveId, pickerId, status } = req.query;
  let tasks = db.getTasks();
  
  if (waveId) tasks = tasks.filter(t => t.waveId === waveId);
  if (pickerId) tasks = tasks.filter(t => t.pickerId === pickerId);
  if (status) tasks = tasks.filter(t => t.status === status);
  
  res.json(createResponse(true, tasks));
});

router.get('/tasks/:id', (req: Request, res: Response) => {
  const task = db.getTaskById(req.params.id);
  if (!task) {
    return res.status(404).json(createResponse(false, undefined, '任务不存在'));
  }
  res.json(createResponse(true, task));
});

router.post('/tasks/:id/pick', (req: Request, res: Response) => {
  const { pickedQuantity } = req.body;
  const task = db.getTaskById(req.params.id);
  
  if (!task) {
    return res.status(404).json(createResponse(false, undefined, '任务不存在'));
  }
  
  if (task.status !== TaskStatus.PICKING) {
    return res.status(400).json(createResponse(false, undefined, '任务状态不正确'));
  }

  if (pickedQuantity < 0 || pickedQuantity > task.quantity) {
    return res.status(400).json(createResponse(false, undefined, '拣货数量不正确'));
  }

  const now = new Date().toISOString();
  const updatedTask = db.updateTask(task.id, {
    pickedQuantity,
    status: TaskStatus.PICKED,
    pickedAt: now
  });

  const order = db.getOrderById(task.orderId);
  if (order) {
    const updatedItems = order.items.map(item => {
      if (item.sku === task.sku) {
        return { ...item, pickedQuantity };
      }
      return item;
    });
    db.updateOrder(order.id, { items: updatedItems });
  }

  const waveTasks = db.getTasksByWaveId(task.waveId);
  const allPicked = waveTasks.every(t => t.status === TaskStatus.PICKED || t.status === TaskStatus.SHORTAGE);
  const anyPicking = waveTasks.some(t => t.status === TaskStatus.PICKING);

  if (allPicked && !anyPicking) {
    db.updateWave(task.waveId, { status: WaveStatus.PICKED });
    const wave = db.getWaveById(task.waveId);
    if (wave) {
      wave.orderIds.forEach(orderId => {
        db.updateOrder(orderId, { status: OrderStatus.PICKED });
      });
    }
  }

  res.json(createResponse(true, updatedTask, '拣货完成'));
});

router.post('/tasks/:id/shortage', (req: Request, res: Response) => {
  const { actualQuantity, remark, reporterId } = req.body;
  const task = db.getTaskById(req.params.id);
  
  if (!task) {
    return res.status(404).json(createResponse(false, undefined, '任务不存在'));
  }

  const reporter = db.getUserById(reporterId);
  if (!reporter) {
    return res.status(400).json(createResponse(false, undefined, '上报人不存在'));
  }

  const now = new Date().toISOString();
  const shortageQuantity = task.quantity - actualQuantity;

  const shortage: ShortageRecord = {
    id: uuidv4(),
    taskId: task.id,
    waveId: task.waveId,
    orderId: task.orderId,
    orderNo: task.orderNo,
    sku: task.sku,
    skuName: task.skuName,
    location: task.location,
    requiredQuantity: task.quantity,
    actualQuantity,
    shortageQuantity,
    status: ShortageStatus.REPORTED,
    reporterId,
    reporterName: reporter.name,
    createdAt: now,
    remark
  };

  db.addShortage(shortage);
  db.updateTask(task.id, {
    status: TaskStatus.SHORTAGE,
    pickedQuantity: actualQuantity
  });

  const order = db.getOrderById(task.orderId);
  if (order) {
    const updatedItems = order.items.map(item => {
      if (item.sku === task.sku) {
        return { ...item, pickedQuantity: actualQuantity };
      }
      return item;
    });
    db.updateOrder(order.id, { items: updatedItems, status: OrderStatus.EXCEPTION });
  }

  const wave = db.getWaveById(task.waveId);
  if (wave && wave.status !== WaveStatus.EXCEPTION) {
    db.updateWave(wave.id, { status: WaveStatus.EXCEPTION });
  }

  res.json(createResponse(true, shortage, '缺货已上报'));
});

router.get('/shortages', (req: Request, res: Response) => {
  const { status } = req.query;
  let shortages = db.getShortages();
  
  if (status) {
    shortages = shortages.filter(s => s.status === status);
  }
  
  res.json(createResponse(true, shortages));
});

router.post('/shortages/:id/resolve', (req: Request, res: Response) => {
  const { solution, handlerId, remark } = req.body;
  const shortage = db.getShortageById(req.params.id);
  
  if (!shortage) {
    return res.status(404).json(createResponse(false, undefined, '缺货记录不存在'));
  }

  const handler = db.getUserById(handlerId);
  if (!handler) {
    return res.status(400).json(createResponse(false, undefined, '处理人不存在'));
  }

  const now = new Date().toISOString();
  const updatedShortage = db.updateShortage(shortage.id, {
    status: ShortageStatus.RESOLVED,
    solution,
    handlerId,
    handlerName: handler.name,
    resolvedAt: now,
    remark
  });

  db.updateTask(shortage.taskId, { status: TaskStatus.PICKED, pickedAt: now });

  const order = db.getOrderById(shortage.orderId);
  if (order) {
    const hasOtherException = order.items.some(item => item.pickedQuantity < item.quantity);
    if (!hasOtherException) {
      db.updateOrder(order.id, { status: OrderStatus.PICKED });
    }
  }

  const waveTasks = db.getTasksByWaveId(shortage.waveId);
  const allPicked = waveTasks.every(t => t.status === TaskStatus.PICKED);
  if (allPicked) {
    db.updateWave(shortage.waveId, { status: WaveStatus.PICKED });
  }

  res.json(createResponse(true, updatedShortage, '缺货已处理'));
});

router.get('/reviews', (req: Request, res: Response) => {
  const { waveId, status } = req.query;
  let reviews = db.getReviews();
  
  if (waveId) reviews = reviews.filter(r => r.waveId === waveId);
  if (status) reviews = reviews.filter(r => r.status === status);
  
  res.json(createResponse(true, reviews));
});

router.post('/reviews', (req: Request, res: Response) => {
  const { waveId, orderId, reviewerId, items, remark } = req.body;
  
  const reviewer = db.getUserById(reviewerId);
  if (!reviewer) {
    return res.status(400).json(createResponse(false, undefined, '复核员不存在'));
  }

  const order = db.getOrderById(orderId);
  if (!order) {
    return res.status(404).json(createResponse(false, undefined, '订单不存在'));
  }

  const now = new Date().toISOString();
  const reviewItems = items.map((item: any) => ({
    ...item,
    difference: item.actualQuantity - item.expectedQuantity
  }));

  const hasDiscrepancy = reviewItems.some((item: any) => item.difference !== 0);

  const review: ReviewRecord = {
    id: uuidv4(),
    waveId,
    orderId,
    orderNo: order.orderNo,
    items: reviewItems,
    status: hasDiscrepancy ? ReviewStatus.DISCREPANCY : ReviewStatus.MATCHED,
    reviewerId,
    reviewerName: reviewer.name,
    createdAt: now,
    completedAt: now,
    remark
  };

  db.addReview(review);
  db.updateOrder(orderId, { 
    status: hasDiscrepancy ? OrderStatus.EXCEPTION : OrderStatus.REVIEWING 
  });

  if (!hasDiscrepancy) {
    const wave = db.getWaveById(waveId);
    if (wave && wave.status === WaveStatus.PICKED) {
      db.updateWave(waveId, { status: WaveStatus.REVIEWING, reviewerId, reviewerName: reviewer.name });
    }
  }

  res.json(createResponse(true, review, hasDiscrepancy ? '存在差异' : '复核通过'));
});

router.get('/packages', (req: Request, res: Response) => {
  res.json(createResponse(true, db.getPackages()));
});

router.post('/packages', (req: Request, res: Response) => {
  const { waveId, orderId, weight, items, packedBy, trackingNo, logisticsCompany, remark } = req.body;
  
  const packer = db.getUserById(packedBy);
  if (!packer) {
    return res.status(400).json(createResponse(false, undefined, '打包人不存在'));
  }

  const order = db.getOrderById(orderId);
  if (!order) {
    return res.status(404).json(createResponse(false, undefined, '订单不存在'));
  }

  const now = new Date().toISOString();
  const packageNo = `PKG${Date.now().toString().slice(-8)}`;

  const pkg: Package = {
    id: uuidv4(),
    packageNo,
    waveId,
    orderId,
    orderNo: order.orderNo,
    weight,
    items,
    packedBy,
    packedByName: packer.name,
    packedAt: now,
    trackingNo,
    logisticsCompany,
    remark
  };

  db.addPackage(pkg);
  db.updateOrder(orderId, { status: OrderStatus.SHIPPED });

  const wave = db.getWaveById(waveId);
  if (wave) {
    const waveOrders = db.getOrders().filter(o => wave.orderIds.includes(o.id));
    const allShipped = waveOrders.every(o => o.status === OrderStatus.SHIPPED);
    if (allShipped) {
      db.updateWave(waveId, { status: WaveStatus.COMPLETED, completedAt: now });
    }
  }

  res.json(createResponse(true, pkg, '打包出库完成'));
});

router.get('/users', (req: Request, res: Response) => {
  const { role } = req.query;
  let users = db.getUsers();
  
  if (role) {
    users = users.filter(u => u.role === role);
  }
  
  const usersWithoutPassword = users.map(({ password, ...rest }) => rest);
  res.json(createResponse(true, usersWithoutPassword));
});

router.post('/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  const user = db.getUserByUsername(username);
  
  if (!user || user.password !== password) {
    return res.status(401).json(createResponse(false, undefined, '用户名或密码错误'));
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json(createResponse(true, userWithoutPassword, '登录成功'));
});

router.get('/locations', (req: Request, res: Response) => {
  res.json(createResponse(true, db.getLocations()));
});

router.get('/dashboard/stats', (req: Request, res: Response) => {
  const orders = db.getOrders();
  const waves = db.getWaves();
  const tasks = db.getTasks();
  const shortages = db.getShortages();

  const stats = {
    pendingOrders: orders.filter(o => o.status === OrderStatus.PENDING).length,
    pickingOrders: orders.filter(o => o.status === OrderStatus.PICKING).length,
    completedOrders: orders.filter(o => o.status === OrderStatus.SHIPPED).length,
    exceptionOrders: orders.filter(o => o.status === OrderStatus.EXCEPTION).length,
    activeWaves: waves.filter(w => w.status === WaveStatus.PICKING).length,
    pendingTasks: tasks.filter(t => t.status === TaskStatus.PENDING).length,
    pickingTasks: tasks.filter(t => t.status === TaskStatus.PICKING).length,
    openShortages: shortages.filter(s => s.status === ShortageStatus.REPORTED).length,
    totalOrders: orders.length,
    totalWaves: waves.length
  };

  res.json(createResponse(true, stats));
});

export default router;
