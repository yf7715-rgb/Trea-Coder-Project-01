import { v4 as uuidv4 } from 'uuid';
import { Order, Wave, PickingTask, ShortageRecord, ReviewRecord, Package, User, Location, OrderStatus, WaveStatus, TaskStatus, ShortageStatus, ReviewStatus } from './types';

class Storage {
  private orders: Order[] = [];
  private waves: Wave[] = [];
  private pickingTasks: PickingTask[] = [];
  private shortages: ShortageRecord[] = [];
  private reviews: ReviewRecord[] = [];
  private packages: Package[] = [];
  private users: User[] = [];
  private locations: Location[] = [];

  constructor() {
    this.initSampleData();
  }

  private initSampleData() {
    // 初始化用户数据
    this.users = [
      { id: '1', username: 'admin', password: '123456', name: '管理员', role: 'admin' },
      { id: '2', username: 'supervisor', password: '123456', name: '张主管', role: 'supervisor' },
      { id: '3', username: 'picker1', password: '123456', name: '李拣货', role: 'picker' },
      { id: '4', username: 'picker2', password: '123456', name: '王拣货', role: 'picker' },
      { id: '5', username: 'reviewer1', password: '123456', name: '赵复核', role: 'reviewer' },
      { id: '6', username: 'customer_service', password: '123456', name: '刘客服', role: 'customer_service' },
    ];

    // 初始化库位数据
    this.locations = [
      { id: 'loc1', code: 'A-01-01', aisle: 'A', shelf: '01', level: '01', zone: '电子', sku: 'SKU001', skuName: '商品A', quantity: 100 },
      { id: 'loc2', code: 'B-01-02', aisle: 'B', shelf: '01', level: '02', zone: '电子', sku: 'SKU002', skuName: '商品B', quantity: 50 },
      { id: 'loc3', code: 'C-02-01', aisle: 'C', shelf: '02', level: '01', zone: '服装', sku: 'SKU003', skuName: '商品C', quantity: 80 },
      { id: 'loc4', code: 'D-02-02', aisle: 'D', shelf: '02', level: '02', zone: '服装', sku: 'SKU004', skuName: '商品D', quantity: 60 },
      { id: 'loc5', code: 'E-03-01', aisle: 'E', shelf: '03', level: '01', zone: '食品', sku: 'SKU005', skuName: '商品E', quantity: 200 },
      { id: 'loc6', code: 'F-03-02', aisle: 'F', shelf: '03', level: '02', zone: '食品', sku: 'SKU006', skuName: '商品F', quantity: 150 },
      { id: 'loc7', code: 'G-04-01', aisle: 'G', shelf: '04', level: '01', zone: '日用', sku: 'SKU007', skuName: '商品G', quantity: 120 },
    ];

    // 初始化订单数据
    const now = new Date();
    this.orders = [
      {
        id: 'order1',
        orderNo: 'SO20241201001',
        customerName: '张三',
        customerPhone: '13800138001',
        address: '北京市朝阳区xxx街道xxx号',
        status: OrderStatus.PENDING,
        priority: 'normal',
        items: [
          { id: 'item1', sku: 'SKU001', skuName: '商品A', location: 'A-01-01', quantity: 2, pickedQuantity: 0 },
          { id: 'item2', sku: 'SKU002', skuName: '商品B', location: 'B-01-02', quantity: 1, pickedQuantity: 0 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order2',
        orderNo: 'SO20241201002',
        customerName: '李四',
        customerPhone: '13800138002',
        address: '上海市浦东新区xxx街道xxx号',
        status: OrderStatus.PENDING,
        priority: 'urgent',
        items: [
          { id: 'item3', sku: 'SKU003', skuName: '商品C', location: 'C-02-01', quantity: 1, pickedQuantity: 0 },
          { id: 'item4', sku: 'SKU004', skuName: '商品D', location: 'D-02-02', quantity: 1, pickedQuantity: 0 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order3',
        orderNo: 'SO20241201003',
        customerName: '王五',
        customerPhone: '13800138003',
        address: '广州市天河区xxx街道xxx号',
        status: OrderStatus.PENDING,
        priority: 'normal',
        items: [
          { id: 'item5', sku: 'SKU001', skuName: '商品A', location: 'A-01-01', quantity: 3, pickedQuantity: 0 },
          { id: 'item6', sku: 'SKU005', skuName: '商品E', location: 'E-03-01', quantity: 2, pickedQuantity: 0 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order4',
        orderNo: 'SO20241201004',
        customerName: '赵六',
        customerPhone: '13800138004',
        address: '深圳市南山区xxx街道xxx号',
        status: OrderStatus.PENDING,
        priority: 'normal',
        items: [
          { id: 'item7', sku: 'SKU002', skuName: '商品B', location: 'B-01-02', quantity: 2, pickedQuantity: 0 },
          { id: 'item8', sku: 'SKU006', skuName: '商品F', location: 'F-03-02', quantity: 1, pickedQuantity: 0 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order5',
        orderNo: 'SO20241201005',
        customerName: '孙七',
        customerPhone: '13800138005',
        address: '杭州市西湖区xxx街道xxx号',
        status: OrderStatus.PENDING,
        priority: 'urgent',
        items: [
          { id: 'item9', sku: 'SKU003', skuName: '商品C', location: 'C-02-01', quantity: 2, pickedQuantity: 0 },
          { id: 'item10', sku: 'SKU007', skuName: '商品G', location: 'G-04-01', quantity: 1, pickedQuantity: 0 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];
  }

  // 订单相关方法
  getOrders(status?: string) {
    if (status) {
      return this.orders.filter(o => o.status === status);
    }
    return this.orders;
  }

  getOrderById(id: string) {
    return this.orders.find(o => o.id === id);
  }

  addOrder(order: Omit<Order, 'id' | 'orderNo' | 'status' | 'createdAt' | 'updatedAt'>) {
    const newOrder: Order = {
      ...order,
      id: uuidv4(),
      orderNo: `SO${Date.now().toString().slice(-10)}`,
      status: OrderStatus.PENDING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.orders.push(newOrder);
    return newOrder;
  }

  updateOrderStatus(id: string, status: OrderStatus) {
    const order = this.orders.find(o => o.id === id);
    if (order) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
    }
    return order;
  }

  updateOrderWaveId(id: string, waveId: string) {
    const order = this.orders.find(o => o.id === id);
    if (order) {
      order.waveId = waveId;
      order.updatedAt = new Date().toISOString();
    }
    return order;
  }

  // 波次相关方法
  getWaves() {
    return this.waves;
  }

  getWaveById(id: string) {
    return this.waves.find(w => w.id === id);
  }

  addWave(wave: Omit<Wave, 'id' | 'waveNo' | 'status' | 'createdAt'>) {
    const newWave: Wave = {
      ...wave,
      id: uuidv4(),
      waveNo: `W${Date.now().toString().slice(-8)}`,
      status: WaveStatus.CREATED,
      createdAt: new Date().toISOString(),
    };
    this.waves.push(newWave);
    return newWave;
  }

  updateWave(id: string, data: Partial<Wave>) {
    const wave = this.waves.find(w => w.id === id);
    if (wave) {
      Object.assign(wave, data);
    }
    return wave;
  }

  // 拣货任务相关方法
  getPickingTasks(params?: { status?: string; pickerId?: string; waveId?: string }) {
    let tasks = this.pickingTasks;
    if (params?.status) {
      tasks = tasks.filter(t => t.status === params.status);
    }
    if (params?.pickerId) {
      tasks = tasks.filter(t => t.pickerId === params.pickerId);
    }
    if (params?.waveId) {
      tasks = tasks.filter(t => t.waveId === params.waveId);
    }
    return tasks;
  }

  getPickingTaskById(id: string) {
    return this.pickingTasks.find(t => t.id === id);
  }

  getPickingTasksByWaveId(waveId: string) {
    return this.pickingTasks.filter(t => t.waveId === waveId);
  }

  addPickingTask(task: Omit<PickingTask, 'id' | 'status' | 'pickedQuantity' | 'createdAt'>) {
    const newTask: PickingTask = {
      ...task,
      id: uuidv4(),
      status: TaskStatus.PENDING,
      pickedQuantity: 0,
      createdAt: new Date().toISOString(),
    };
    this.pickingTasks.push(newTask);
    return newTask;
  }

  updatePickingTask(id: string, data: Partial<PickingTask>) {
    const task = this.pickingTasks.find(t => t.id === id);
    if (task) {
      Object.assign(task, data);
    }
    return task;
  }

  // 缺货相关方法
  getShortages(status?: string) {
    if (status) {
      return this.shortages.filter(s => s.status === status);
    }
    return this.shortages;
  }

  getShortageById(id: string) {
    return this.shortages.find(s => s.id === id);
  }

  getShortagesByOrderId(orderId: string) {
    return this.shortages.filter(s => s.orderId === orderId);
  }

  addShortage(shortage: Omit<ShortageRecord, 'id' | 'status' | 'createdAt'>) {
    const newShortage: ShortageRecord = {
      ...shortage,
      id: uuidv4(),
      status: ShortageStatus.REPORTED,
      createdAt: new Date().toISOString(),
    };
    this.shortages.push(newShortage);
    return newShortage;
  }

  updateShortage(id: string, data: Partial<ShortageRecord>) {
    const shortage = this.shortages.find(s => s.id === id);
    if (shortage) {
      Object.assign(shortage, data);
    }
    return shortage;
  }

  // 复核相关方法
  getReviews() {
    return this.reviews;
  }

  getReviewById(id: string) {
    return this.reviews.find(r => r.id === id);
  }

  addReview(review: Omit<ReviewRecord, 'id' | 'status' | 'createdAt'>) {
    const newReview: ReviewRecord = {
      ...review,
      id: uuidv4(),
      status: ReviewStatus.MATCHED,
      createdAt: new Date().toISOString(),
    };
    // 检查是否有差异
    const hasDiscrepancy = review.items.some(item => item.expectedQuantity !== item.actualQuantity);
    if (hasDiscrepancy) {
      newReview.status = ReviewStatus.DISCREPANCY;
    }
    this.reviews.push(newReview);
    return newReview;
  }

  updateReview(id: string, data: Partial<ReviewRecord>) {
    const review = this.reviews.find(r => r.id === id);
    if (review) {
      Object.assign(review, data);
    }
    return review;
  }

  // 包裹相关方法
  getPackages() {
    return this.packages;
  }

  getPackageById(id: string) {
    return this.packages.find(p => p.id === id);
  }

  addPackage(pkg: Omit<Package, 'id' | 'packageNo' | 'packedAt'>) {
    const newPackage: Package = {
      ...pkg,
      id: uuidv4(),
      packageNo: `P${Date.now().toString().slice(-8)}`,
      packedAt: new Date().toISOString(),
    };
    this.packages.push(newPackage);
    return newPackage;
  }

  // 用户相关方法
  getUsers(role?: string) {
    if (role) {
      return this.users.filter(u => u.role === role);
    }
    return this.users;
  }

  getUserById(id: string) {
    return this.users.find(u => u.id === id);
  }

  getUserByUsername(username: string) {
    return this.users.find(u => u.username === username);
  }

  // 库位相关方法
  getLocations() {
    return this.locations;
  }

  getLocationById(id: string) {
    return this.locations.find(l => l.id === id);
  }

  getLocationByCode(code: string) {
    return this.locations.find(l => l.code === code);
  }
}

export const storage = new Storage();
