export enum OrderStatus {
  PENDING = 'pending',
  IN_WAVE = 'in_wave',
  PICKING = 'picking',
  PICKED = 'picked',
  REVIEWING = 'reviewing',
  PACKED = 'packed',
  COMPLETED = 'completed',
  SHIPPED = 'shipped',
  EXCEPTION = 'exception'
}

export enum WaveStatus {
  CREATED = 'created',
  PICKING = 'picking',
  PICKED = 'picked',
  REVIEWING = 'reviewing',
  COMPLETED = 'completed',
  EXCEPTION = 'exception'
}

export enum TaskStatus {
  PENDING = 'pending',
  PICKING = 'picking',
  PICKED = 'picked',
  SHORTAGE = 'shortage',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum ShortageStatus {
  REPORTED = 'reported',
  CONFIRMED = 'confirmed',
  RESOLVED = 'resolved',
  CANCELLED = 'cancelled'
}

export enum ReviewStatus {
  PENDING = 'pending',
  REVIEWING = 'reviewing',
  MATCHED = 'matched',
  DISCREPANCY = 'discrepancy',
  RESOLVED = 'resolved'
}

export interface OrderItem {
  id: string;
  sku: string;
  skuName: string;
  quantity: number;
  pickedQuantity: number;
  location: string;
}

export interface Order {
  id: string;
  orderNo: string;
  customerName: string;
  customerPhone: string;
  address: string;
  items: OrderItem[];
  status: OrderStatus;
  waveId?: string;
  createdAt: string;
  updatedAt: string;
  priority: 'normal' | 'urgent';
  remark?: string;
}

export interface Wave {
  id: string;
  waveNo: string;
  name: string;
  orderIds: string[];
  status: WaveStatus;
  pickerId?: string;
  pickerName?: string;
  reviewerId?: string;
  reviewerName?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  remark?: string;
  tasks?: PickingTask[];
  orders?: Order[];
}

export interface PickingTask {
  id: string;
  waveId: string;
  orderId: string;
  orderNo: string;
  sku: string;
  skuName: string;
  location: string;
  quantity: number;
  pickedQuantity: number;
  status: TaskStatus;
  pickerId?: string;
  pickerName?: string;
  createdAt: string;
  pickedAt?: string;
}

export interface ShortageRecord {
  id: string;
  taskId: string;
  waveId: string;
  orderId: string;
  orderNo: string;
  sku: string;
  skuName: string;
  location: string;
  requiredQuantity: number;
  actualQuantity: number;
  shortageQuantity: number;
  status: ShortageStatus;
  reporterId: string;
  reporterName: string;
  handlerId?: string;
  handlerName?: string;
  createdAt: string;
  resolvedAt?: string;
  solution?: string;
  remark?: string;
}

export interface ReviewRecord {
  id: string;
  waveId: string;
  orderId: string;
  orderNo: string;
  items: {
    sku: string;
    skuName: string;
    expectedQuantity: number;
    actualQuantity: number;
    difference: number;
  }[];
  status: ReviewStatus;
  reviewerId: string;
  reviewerName: string;
  createdAt: string;
  completedAt?: string;
  remark?: string;
}

export interface Package {
  id: string;
  packageNo: string;
  waveId: string;
  orderId: string;
  orderNo: string;
  weight: number;
  items: {
    sku: string;
    skuName: string;
    quantity: number;
  }[];
  packedBy: string;
  packedByName: string;
  packedAt: string;
  trackingNo?: string;
  logisticsCompany?: string;
  remark?: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'supervisor' | 'picker' | 'reviewer' | 'customer_service';
}

export interface Location {
  id: string;
  code: string;
  aisle: string;
  shelf: string;
  level: string;
  zone: string;
  sku?: string;
  skuName?: string;
  quantity: number;
}

export interface DashboardStats {
  pendingOrders: number;
  pickingOrders: number;
  completedOrders: number;
  exceptionOrders: number;
  activeWaves: number;
  pendingTasks: number;
  pickingTasks: number;
  openShortages: number;
  totalOrders: number;
  totalWaves: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
