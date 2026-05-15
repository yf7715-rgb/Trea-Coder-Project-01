import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 仪表板
export const dashboardApi = {
  getStats: () => api.get('/dashboard'),
};

// 订单
export const orderApi = {
  getOrders: () => api.get('/orders'),
};

// 波次
export const waveApi = {
  getWaves: () => api.get('/waves'),
  createWave: (data: { orderIds: string[]; name?: string; remark?: string }) => 
    api.post('/waves', data),
  startWave: (id: string, data: { pickerId: string; pickerName: string }) => 
    api.post(`/waves/${id}/start`, data),
};

// 拣货任务
export const taskApi = {
  getTasks: (params?: { status?: string; pickerId?: string }) => 
    api.get('/picking-tasks', { params }),
  completeTask: (id: string, data?: { pickedQuantity?: number }) => 
    api.post(`/picking-tasks/${id}/complete`, data),
  reportShortage: (id: string, data: { 
    actualQuantity: number; 
    shortageQuantity: number; 
    remark?: string; 
    reporterId: string; 
    reporterName: string;
  }) => api.post(`/picking-tasks/${id}/shortage`, data),
};

// 缺货
export const shortageApi = {
  getShortages: (params?: { status?: string }) => 
    api.get('/shortages', { params }),
  resolveShortage: (id: string, data: {
    solution: string;
    handlerId: string;
    handlerName: string;
    remark?: string;
  }) => api.post(`/shortages/${id}/resolve`, data),
};

// 复核
export const reviewApi = {
  getReviews: () => api.get('/reviews'),
  createReview: (data: {
    waveId: string;
    orderId: string;
    reviewerId: string;
    items: { sku: string; skuName: string; expectedQuantity: number; actualQuantity: number }[];
    remark?: string;
  }) => api.post('/reviews', data),
};

// 包裹
export const packageApi = {
  getPackages: () => api.get('/packages'),
  createPackage: (data: {
    waveId: string;
    orderId: string;
    weight: number;
    items: { sku: string; skuName: string; quantity: number }[];
    packedBy: string;
    trackingNo: string;
    logisticsCompany: string;
    remark?: string;
  }) => api.post('/packages', data),
};

// 用户
export const userApi = {
  getUsers: (params?: { role?: string }) => 
    api.get('/users', { params }),
};

// 认证
export const authApi = {
  login: (data: { username: string; password: string }) => 
    api.post('/auth/login', data),
};

export default api;
