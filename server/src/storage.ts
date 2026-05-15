import { Order, Wave, WaveOrder, PickingTask, ShortageRecord, ReviewRecord, Package, User, OrderStatus, WaveStatus, TaskStatus, ShortageStatus, ReviewStatus } from './types';

class Storage {
  private orders: Order[] = [];
  private waves: Wave[] = [];
  private waveOrders: WaveOrder[] = [];
  private pickingTasks: PickingTask[] = [];
  private shortages: ShortageRecord[] = [];
  private reviews: ReviewRecord[] = [];
  private packages: Package[] = [];
  private users: User[] = [];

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

    // 初始化订单数据
    const now = new Date();
    this.orders = [
      {
        id: 'order1',
        orderNo: 'SO20241201001',
        customerName: '张三',
        status: OrderStatus.PENDING,
        totalAmount: 299.00,
        totalQuantity: 3,
        items: [
          { id: 'item1', sku: 'SKU001', skuName: '商品A', location: 'A-01-01', quantity: 2, price: 99.00 },
          { id: 'item2', sku: 'SKU002', skuName: '商品B', location: 'B-01-02', quantity: 1, price: 101.00 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order2',
        orderNo: 'SO20241201002',
        customerName: '李四',
        status: OrderStatus.PENDING,
        totalAmount: 456.00,
        totalQuantity: 2,
        items: [
          { id: 'item3', sku: 'SKU003', skuName: '商品C', location: 'C-02-01', quantity: 1, price: 200.00 },
          { id: 'item4', sku: 'SKU004', skuName: '商品D', location: 'D-02-02', quantity: 1, price: 256.00 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order3',
        orderNo: 'SO20241201003',
        customerName: '王五',
        status: OrderStatus.PENDING,
        totalAmount: 789.00,
        totalQuantity: 5,
        items: [
          { id: 'item5', sku: 'SKU001', skuName: '商品A', location: 'A-01-01', quantity: 3, price: 99.00 },
          { id: 'item6', sku: 'SKU005', skuName: '商品E', location: 'E-03-01', quantity: 2, price: 246.00 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order4',
        orderNo: 'SO20241201004',
        customerName: '赵六',
        status: OrderStatus.PENDING,
        totalAmount: 333.00,
        totalQuantity: 3,
        items: [
          { id: 'item7', sku: 'SKU002', skuName: '商品B', location: 'B-01-02', quantity: 2, price: 101.00 },
          { id: 'item8', sku: 'SKU006', skuName: '商品F', location: 'F-03-02', quantity: 1, price: 131.00 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'order5',
        orderNo: 'SO20241201005',
        customerName: '孙七',
        status: OrderStatus.PENDING,
        totalAmount: 555.00,
        totalQuantity: 4,
        items: [
          { id: 'item9', sku: 'SKU003', skuName: '商品C', location: 'C-02-01', quantity: 2, price: 200.00 },
          { id: 'item10', sku: 'SKU007', skuName: '商品G', location: 'G-04-01', quantity: 1, price: 155.00 },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ];
  }

  getOrders() {
    return this.orders;
  }

  getOrderById(id: string) {
    return this.orders.find(o => o.id === id);
  }

  updateOrderStatus(id: string, status: OrderStatus) {
    const order = this.orders.find(o => o.id === id);
    if (order) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
    }
  }

  getWaves() {
    return this.waves;
  }

  getWaveById(id: string) {
    return this.waves.find(w => w.id === id);
  }

  addWave(wave: Wave) {
    this.waves.push(wave);
  }

  updateWave(id: string, data: Partial<Wave>) {
    const wave = this.waves.find(w => w.id === id);
    if (wave) {
      Object.assign(wave, data);
    }
  }

  getWaveOrdersByWaveId(waveId: string) {
    return this.waveOrders.filter(wo => wo.waveId === waveId);
  }

  addWaveOrder(waveOrder: WaveOrder) {
    this.waveOrders.push(waveOrder);
  }

  updateWaveOrderStatus(id: string, status: WaveStatus) {
    const waveOrder = this.waveOrders.find(wo => wo.id === id);
    if (waveOrder) {
      waveOrder.status = status;
    }
  }

  getPickingTasks() {
    return this.pickingTasks;
  }

  getPickingTaskById(id: string) {
    return this.pickingTasks.find(t => t.id === id);
  }

  getPickingTasksByWaveId(waveId: string) {
    return this.pickingTasks.filter(t => t.waveId === waveId);
  }

  addPickingTask(task: PickingTask) {
    this.pickingTasks.push(task);
  }

  updatePickingTask(id: string, data: Partial<PickingTask>) {
    const task = this.pickingTasks.find(t => t.id === id);
    if (task) {
      Object.assign(task, data);
    }
  }

  getShortages() {
    return this.shortages;
  }

  getShortageById(id: string) {
    return this.shortages.find(s => s.id === id);
  }

  getShortagesByOrderId(orderId: string) {
    return this.shortages.filter(s => s.orderId === orderId);
  }

  addShortage(shortage: ShortageRecord) {
    this.shortages.push(shortage);
  }

  updateShortage(id: string, data: Partial<ShortageRecord>) {
    const shortage = this.shortages.find(s => s.id === id);
    if (shortage) {
      Object.assign(shortage, data);
    }
  }

  getReviews() {
    return this.reviews;
  }

  addReview(review: ReviewRecord) {
    this.reviews.push(review);
  }

  getPackages() {
    return this.packages;
  }

  addPackage(pkg: Package) {
    this.packages.push(pkg);
  }

  getUsers() {
    return this.users;
  }

  getUserById(id: string) {
    return this.users.find(u => u.id === id);
  }
}

export const storage = new Storage();
