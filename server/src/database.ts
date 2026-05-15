import { v4 as uuidv4 } from 'uuid';
import {
  Order,
  Wave,
  PickingTask,
  ShortageRecord,
  ReviewRecord,
  Package,
  User,
  Location,
  OrderStatus,
  WaveStatus,
  TaskStatus,
  ShortageStatus,
  ReviewStatus
} from './types';

export class Database {
  private orders: Map<string, Order> = new Map();
  private waves: Map<string, Wave> = new Map();
  private tasks: Map<string, PickingTask> = new Map();
  private shortages: Map<string, ShortageRecord> = new Map();
  private reviews: Map<string, ReviewRecord> = new Map();
  private packages: Map<string, Package> = new Map();
  private users: Map<string, User> = new Map();
  private locations: Map<string, Location> = new Map();

  constructor() {
    this.initializeData();
  }

  private initializeData() {
    const users: User[] = [
      { id: uuidv4(), username: 'admin', name: '系统管理员', role: 'admin', password: 'admin123' },
      { id: uuidv4(), username: 'supervisor', name: '张主管', role: 'supervisor', password: '123456' },
      { id: uuidv4(), username: 'picker1', name: '李拣货', role: 'picker', password: '123456' },
      { id: uuidv4(), username: 'picker2', name: '王拣货', role: 'picker', password: '123456' },
      { id: uuidv4(), username: 'reviewer1', name: '赵复核', role: 'reviewer', password: '123456' },
      { id: uuidv4(), username: 'cs1', name: '陈客服', role: 'customer_service', password: '123456' },
    ];
    users.forEach(u => this.users.set(u.id, u));

    const locations: Location[] = [
      { id: uuidv4(), code: 'A-01-01-1', aisle: 'A', shelf: '01', level: '01', zone: 'A区', sku: 'SKU001', skuName: '商品A', quantity: 100 },
      { id: uuidv4(), code: 'A-01-02-1', aisle: 'A', shelf: '01', level: '02', zone: 'A区', sku: 'SKU002', skuName: '商品B', quantity: 50 },
      { id: uuidv4(), code: 'A-02-01-1', aisle: 'A', shelf: '02', level: '01', zone: 'A区', sku: 'SKU003', skuName: '商品C', quantity: 80 },
      { id: uuidv4(), code: 'B-01-01-1', aisle: 'B', shelf: '01', level: '01', zone: 'B区', sku: 'SKU004', skuName: '商品D', quantity: 200 },
      { id: uuidv4(), code: 'B-01-02-1', aisle: 'B', shelf: '01', level: '02', zone: 'B区', sku: 'SKU005', skuName: '商品E', quantity: 120 },
      { id: uuidv4(), code: 'B-02-01-1', aisle: 'B', shelf: '02', level: '01', zone: 'B区', sku: 'SKU006', skuName: '商品F', quantity: 0 },
      { id: uuidv4(), code: 'C-01-01-1', aisle: 'C', shelf: '01', level: '01', zone: 'C区', sku: 'SKU007', skuName: '商品G', quantity: 75 },
    ];
    locations.forEach(l => this.locations.set(l.id, l));

    const now = new Date().toISOString();
    const orders: Order[] = [
      {
        id: uuidv4(),
        orderNo: 'ORD20240115001',
        customerName: '张三',
        customerPhone: '13800138001',
        address: '北京市朝阳区xxx街道123号',
        items: [
          { id: uuidv4(), sku: 'SKU001', skuName: '商品A', quantity: 2, pickedQuantity: 0, location: 'A-01-01-1' },
          { id: uuidv4(), sku: 'SKU002', skuName: '商品B', quantity: 1, pickedQuantity: 0, location: 'A-01-02-1' },
        ],
        status: OrderStatus.PENDING,
        createdAt: now,
        updatedAt: now,
        priority: 'normal'
      },
      {
        id: uuidv4(),
        orderNo: 'ORD20240115002',
        customerName: '李四',
        customerPhone: '13800138002',
        address: '上海市浦东新区xxx路456号',
        items: [
          { id: uuidv4(), sku: 'SKU003', skuName: '商品C', quantity: 5, pickedQuantity: 0, location: 'A-02-01-1' },
          { id: uuidv4(), sku: 'SKU004', skuName: '商品D', quantity: 3, pickedQuantity: 0, location: 'B-01-01-1' },
        ],
        status: OrderStatus.PENDING,
        createdAt: now,
        updatedAt: now,
        priority: 'urgent'
      },
      {
        id: uuidv4(),
        orderNo: 'ORD20240115003',
        customerName: '王五',
        customerPhone: '13800138003',
        address: '广州市天河区xxx大道789号',
        items: [
          { id: uuidv4(), sku: 'SKU005', skuName: '商品E', quantity: 10, pickedQuantity: 0, location: 'B-01-02-1' },
        ],
        status: OrderStatus.PENDING,
        createdAt: now,
        updatedAt: now,
        priority: 'normal'
      },
      {
        id: uuidv4(),
        orderNo: 'ORD20240115004',
        customerName: '赵六',
        customerPhone: '13800138004',
        address: '深圳市南山区xxx科技园1号楼',
        items: [
          { id: uuidv4(), sku: 'SKU001', skuName: '商品A', quantity: 3, pickedQuantity: 0, location: 'A-01-01-1' },
          { id: uuidv4(), sku: 'SKU007', skuName: '商品G', quantity: 2, pickedQuantity: 0, location: 'C-01-01-1' },
        ],
        status: OrderStatus.PENDING,
        createdAt: now,
        updatedAt: now,
        priority: 'normal'
      },
      {
        id: uuidv4(),
        orderNo: 'ORD20240115005',
        customerName: '孙七',
        customerPhone: '13800138005',
        address: '杭州市西湖区xxx商业中心B座',
        items: [
          { id: uuidv4(), sku: 'SKU002', skuName: '商品B', quantity: 4, pickedQuantity: 0, location: 'A-01-02-1' },
          { id: uuidv4(), sku: 'SKU006', skuName: '商品F', quantity: 1, pickedQuantity: 0, location: 'B-02-01-1' },
        ],
        status: OrderStatus.PENDING,
        createdAt: now,
        updatedAt: now,
        priority: 'urgent'
      },
    ];
    orders.forEach(o => this.orders.set(o.id, o));
  }

  getOrders(): Order[] {
    return Array.from(this.orders.values());
  }

  getOrderById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  addOrder(order: Order): Order {
    this.orders.set(order.id, order);
    return order;
  }

  updateOrder(id: string, updates: Partial<Order>): Order | undefined {
    const order = this.orders.get(id);
    if (order) {
      const updated = { ...order, ...updates, updatedAt: new Date().toISOString() };
      this.orders.set(id, updated);
      return updated;
    }
    return undefined;
  }

  getWaves(): Wave[] {
    return Array.from(this.waves.values());
  }

  getWaveById(id: string): Wave | undefined {
    return this.waves.get(id);
  }

  addWave(wave: Wave): Wave {
    this.waves.set(wave.id, wave);
    return wave;
  }

  updateWave(id: string, updates: Partial<Wave>): Wave | undefined {
    const wave = this.waves.get(id);
    if (wave) {
      const updated = { ...wave, ...updates };
      this.waves.set(id, updated);
      return updated;
    }
    return undefined;
  }

  getTasks(): PickingTask[] {
    return Array.from(this.tasks.values());
  }

  getTaskById(id: string): PickingTask | undefined {
    return this.tasks.get(id);
  }

  getTasksByWaveId(waveId: string): PickingTask[] {
    return Array.from(this.tasks.values()).filter(t => t.waveId === waveId);
  }

  getTasksByPickerId(pickerId: string): PickingTask[] {
    return Array.from(this.tasks.values()).filter(t => t.pickerId === pickerId);
  }

  addTask(task: PickingTask): PickingTask {
    this.tasks.set(task.id, task);
    return task;
  }

  updateTask(id: string, updates: Partial<PickingTask>): PickingTask | undefined {
    const task = this.tasks.get(id);
    if (task) {
      const updated = { ...task, ...updates };
      this.tasks.set(id, updated);
      return updated;
    }
    return undefined;
  }

  getShortages(): ShortageRecord[] {
    return Array.from(this.shortages.values());
  }

  getShortageById(id: string): ShortageRecord | undefined {
    return this.shortages.get(id);
  }

  addShortage(shortage: ShortageRecord): ShortageRecord {
    this.shortages.set(shortage.id, shortage);
    return shortage;
  }

  updateShortage(id: string, updates: Partial<ShortageRecord>): ShortageRecord | undefined {
    const shortage = this.shortages.get(id);
    if (shortage) {
      const updated = { ...shortage, ...updates };
      this.shortages.set(id, updated);
      return updated;
    }
    return undefined;
  }

  getReviews(): ReviewRecord[] {
    return Array.from(this.reviews.values());
  }

  getReviewById(id: string): ReviewRecord | undefined {
    return this.reviews.get(id);
  }

  getReviewsByWaveId(waveId: string): ReviewRecord[] {
    return Array.from(this.reviews.values()).filter(r => r.waveId === waveId);
  }

  addReview(review: ReviewRecord): ReviewRecord {
    this.reviews.set(review.id, review);
    return review;
  }

  updateReview(id: string, updates: Partial<ReviewRecord>): ReviewRecord | undefined {
    const review = this.reviews.get(id);
    if (review) {
      const updated = { ...review, ...updates };
      this.reviews.set(id, updated);
      return updated;
    }
    return undefined;
  }

  getPackages(): Package[] {
    return Array.from(this.packages.values());
  }

  getPackageById(id: string): Package | undefined {
    return this.packages.get(id);
  }

  addPackage(pkg: Package): Package {
    this.packages.set(pkg.id, pkg);
    return pkg;
  }

  getUsers(): User[] {
    return Array.from(this.users.values());
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  getUserByUsername(username: string): User | undefined {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  getLocations(): Location[] {
    return Array.from(this.locations.values());
  }

  getLocationByCode(code: string): Location | undefined {
    return Array.from(this.locations.values()).find(l => l.code === code);
  }

  updateLocation(id: string, updates: Partial<Location>): Location | undefined {
    const location = this.locations.get(id);
    if (location) {
      const updated = { ...location, ...updates };
      this.locations.set(id, updated);
      return updated;
    }
    return undefined;
  }
}

export const db = new Database();
