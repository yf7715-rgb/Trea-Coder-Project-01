import axios from 'axios';
import { ApiResponse } from './types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// 仪表板
export const dashboardApi = {
  getStats: (): Promise<ApiResponse> => api.get('/dashboard').then(res => res.data),
};

// 订单
export const orderApi = {
  getOrders: (status?: string): Promise<ApiResponse> => 
    api.get('/orders', { params: status ? { status } : undefined }).then(res => res.data),
  getOrderById: (id: string): Promise<ApiResponse> => 
    api.get(`/orders/${id}`).then(res => res.data),
  createOrder: (data: {
    customerName: string;
    customerPhone: string;
    address: string;
    items: { sku: string; skuName: string; quantity: number; location: string }[];
    priority?: 'normal' | 'urgent';
    remark?: string;
  }): Promise<ApiResponse> => api.post('/orders', data).then(res => res.data),
  updateOrderStatus: (id: string, status: string): Promise<ApiResponse> => 
    api.put(`/orders/${id}/status`, { status }).then(res => res.data),
};

// 波次
export const waveApi = {
  getWaves: (): Promise<ApiResponse> => api.get('/waves').then(res => res.data),
  getWaveById: (id: string): Promise<ApiResponse> => 
    api.get(`/waves/${id}`).then(res => res.data),
  createWave: (data: { 
    orderIds: string[]; 
    name?: string; 
    remark?: string;
  }): Promise<ApiResponse> => api.post('/waves', data).then(res => res.data),
  startWave: (id: string, pickerId: string): Promise<ApiResponse> => 
    api.post(`/waves/${id}/start`, { pickerId }).then(res => res.data),
  completeWave: (id: string): Promise<ApiResponse> => 
    api.post(`/waves/${id}/complete`).then(res => res.data),
};

// 拣货任务
export const taskApi = {
  getTasks: (params?: { status?: string; pickerId?: string; waveId?: string }): Promise<ApiResponse> => 
    api.get('/picking-tasks', { params }).then(res => res.data),
  getTaskById: (id: string): Promise<ApiResponse> => 
    api.get(`/picking-tasks/${id}`).then(res => res.data),
  startTask: (id: string): Promise<ApiResponse> => 
    api.post(`/picking-tasks/${id}/start`).then(res => res.data),
  completeTask: (id: string, data?: { pickedQuantity?: number }): Promise<ApiResponse> => 
    api.post(`/picking-tasks/${id}/complete`, data).then(res => res.data),
  reportShortage: (id: string, data: { 
    actualQuantity: number; 
    shortageQuantity: number; 
    remark?: string; 
    reporterId: string; 
    reporterName: string;
  }): Promise<ApiResponse> => api.post(`/picking-tasks/${id}/shortage`, data).then(res => res.data),
};

// 缺货
export const shortageApi = {
  getShortages: (params?: { status?: string }): Promise<ApiResponse> => 
    api.get('/shortages', { params }).then(res => res.data),
  getShortageById: (id: string): Promise<ApiResponse> => 
    api.get(`/shortages/${id}`).then(res => res.data),
  resolveShortage: (id: string, data: {
    solution: string;
    handlerId: string;
    handlerName: string;
    remark?: string;
  }): Promise<ApiResponse> => api.post(`/shortages/${id}/resolve`, data).then(res => res.data),
};

// 复核
export const reviewApi = {
  getReviews: (): Promise<ApiResponse> => api.get('/reviews').then(res => res.data),
  getReviewById: (id: string): Promise<ApiResponse> => 
    api.get(`/reviews/${id}`).then(res => res.data),
  createReview: (data: {
    waveId: string;
    orderId: string;
    reviewerId: string;
    items: { sku: string; skuName: string; expectedQuantity: number; actualQuantity: number }[];
    remark?: string;
  }): Promise<ApiResponse> => api.post('/reviews', data).then(res => res.data),
  resolveDiscrepancy: (id: string, data: {
    handlerId: string;
    handlerName: string;
    solution: string;
    remark?: string;
  }): Promise<ApiResponse> => api.post(`/reviews/${id}/resolve`, data).then(res => res.data),
};

// 包裹
export const packageApi = {
  getPackages: (): Promise<ApiResponse> => api.get('/packages').then(res => res.data),
  getPackageById: (id: string): Promise<ApiResponse> => 
    api.get(`/packages/${id}`).then(res => res.data),
  createPackage: (data: {
    waveId: string;
    orderId: string;
    weight: number;
    items: { sku: string; skuName: string; quantity: number }[];
    packedBy: string;
    packedByName: string;
    trackingNo?: string;
    logisticsCompany?: string;
    remark?: string;
  }): Promise<ApiResponse> => api.post('/packages', data).then(res => res.data),
};

// 订单
export const orderApi = {
  getOrders: (status?: string): Promise<ApiResponse> => 
    api.get('/orders', { params: status ? { status } : undefined }).then(res => res.data),
  getOrderById: (id: string): Promise<ApiResponse> => 
    api.get(`/orders/${id}`).then(res => res.data),
  updateOrderStatus: (id: string, status: string): Promise<ApiResponse> => 
    api.put(`/orders/${id}/status`, { status }).then(res => res.data),
  shipOrder: (id: string): Promise<ApiResponse> => 
    api.post(`/orders/${id}/ship`).then(res => res.data),
};

// 用户
export const userApi = {
  getUsers: (params?: { role?: string }): Promise<ApiResponse> => 
    api.get('/users', { params }).then(res => res.data),
  getUserById: (id: string): Promise<ApiResponse> => 
    api.get(`/users/${id}`).then(res => res.data),
};

// 认证
export const authApi = {
  login: (data: { username: string; password: string }): Promise<ApiResponse> => 
    api.post('/auth/login', data).then(res => res.data),
};

// 库位
export const locationApi = {
  getLocations: (): Promise<ApiResponse> => api.get('/locations').then(res => res.data),
  getLocationById: (id: string): Promise<ApiResponse> => 
    api.get(`/locations/${id}`).then(res => res.data),
};

export default api;
