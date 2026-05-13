import {
  mockDeliveryOrders,
  mockDrugBatches,
  mockTemperatureNodes,
  mockRouteStatuses,
  mockTemperatureAlarms,
  mockSignOffReviews,
  mockRejectionReasons,
  mockQualityControls,
  mockUsers
} from '@/data/mockData';
import type {
  DeliveryOrder,
  DrugBatch,
  TemperatureNode,
  RouteStatus,
  TemperatureAlarm,
  SignOffReview,
  RejectionReason,
  QualityControl,
  User,
  FilterParams,
  PaginatedResponse,
  ApiResponse
} from '@/types';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const SIMULATED_DELAY = 300;

function handleResponse<T>(data: T, success = true, message = '操作成功'): ApiResponse<T> {
  return {
    code: success ? 200 : 500,
    message: success ? message : '操作失败',
    data
  };
}

function paginate<T>(items: T[], page: number, pageSize: number): PaginatedResponse<T> {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    items: items.slice(start, end),
    total: items.length,
    page,
    pageSize
  };
}

export const deliveryOrderService = {
  async list(params: FilterParams = {}): Promise<ApiResponse<PaginatedResponse<DeliveryOrder>>> {
    await delay(SIMULATED_DELAY);
    let orders = [...mockDeliveryOrders];
    
    if (params.keyword) {
      const keyword = params.keyword.toLowerCase();
      orders = orders.filter(o =>
        o.orderNo.toLowerCase().includes(keyword) ||
        o.pharmacyName.toLowerCase().includes(keyword) ||
        o.driverName.toLowerCase().includes(keyword)
      );
    }
    
    if (params.status) {
      orders = orders.filter(o => o.status === params.status);
    }
    
    if (params.startDate) {
      orders = orders.filter(o => o.deliveryDate >= params.startDate!);
    }
    
    if (params.endDate) {
      orders = orders.filter(o => o.deliveryDate <= params.endDate!);
    }
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(orders, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<DeliveryOrder | null>> {
    await delay(SIMULATED_DELAY);
    const order = mockDeliveryOrders.find(o => o.id === id) || null;
    return handleResponse(order);
  },

  async create(data: Partial<DeliveryOrder>): Promise<ApiResponse<DeliveryOrder>> {
    await delay(SIMULATED_DELAY);
    const newOrder: DeliveryOrder = {
      id: `order-${Date.now()}`,
      orderNo: data.orderNo || `PS${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
      pharmacyName: data.pharmacyName || '',
      warehouseName: data.warehouseName || '',
      pharmacyAddress: data.pharmacyAddress || { province: '', city: '', district: '', detail: '' },
      warehouseAddress: data.warehouseAddress || { province: '', city: '', district: '', detail: '' },
      deliveryDate: data.deliveryDate || new Date().toISOString().slice(0, 10),
      deliveryTime: data.deliveryTime || '08:00-12:00',
      status: data.status || 'pending',
      driverId: data.driverId || '',
      driverName: data.driverName || '',
      vehicleNo: data.vehicleNo || '',
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
      description: data.description || '',
      totalQuantity: data.totalQuantity || 0,
      alarmCount: data.alarmCount || 0,
      temperatureRange: data.temperatureRange || { min: 2, max: 8 }
    };
    mockDeliveryOrders.unshift(newOrder);
    return handleResponse(newOrder);
  },

  async update(id: string, data: Partial<DeliveryOrder>): Promise<ApiResponse<DeliveryOrder | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockDeliveryOrders.findIndex(o => o.id === id);
    if (index === -1) return handleResponse(null, false, '订单不存在');
    
    mockDeliveryOrders[index] = {
      ...mockDeliveryOrders[index],
      ...data,
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockDeliveryOrders[index]);
  },

  async delete(id: string): Promise<ApiResponse<boolean>> {
    await delay(SIMULATED_DELAY);
    const index = mockDeliveryOrders.findIndex(o => o.id === id);
    if (index === -1) return handleResponse(false, false, '订单不存在');
    
    mockDeliveryOrders.splice(index, 1);
    return handleResponse(true);
  },

  async updateStatus(id: string, status: DeliveryOrder['status']): Promise<ApiResponse<DeliveryOrder | null>> {
    await delay(SIMULATED_DELAY);
    return this.update(id, { status });
  }
};

export const drugBatchService = {
  async list(params: FilterParams & { orderId?: string } = {}): Promise<ApiResponse<PaginatedResponse<DrugBatch>>> {
    await delay(SIMULATED_DELAY);
    let batches = [...mockDrugBatches];
    
    if (params.orderId) {
      batches = batches.filter(b => b.orderId === params.orderId);
    }
    
    if (params.keyword) {
      const keyword = params.keyword.toLowerCase();
      batches = batches.filter(b =>
        b.drugName.toLowerCase().includes(keyword) ||
        b.batchNo.toLowerCase().includes(keyword) ||
        b.drugCode.toLowerCase().includes(keyword)
      );
    }
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(batches, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<DrugBatch | null>> {
    await delay(SIMULATED_DELAY);
    const batch = mockDrugBatches.find(b => b.id === id) || null;
    return handleResponse(batch);
  },

  async create(data: Partial<DrugBatch>): Promise<ApiResponse<DrugBatch>> {
    await delay(SIMULATED_DELAY);
    const newBatch: DrugBatch = {
      id: `batch-${Date.now()}`,
      batchNo: data.batchNo || `B${Date.now()}`,
      orderId: data.orderId || '',
      drugName: data.drugName || '',
      drugCode: data.drugCode || '',
      genericName: data.genericName || '',
      manufacturer: data.manufacturer || '',
      specification: data.specification || '',
      batchNumber: data.batchNumber || '',
      productionDate: data.productionDate || new Date().toISOString().slice(0, 10),
      expiryDate: data.expiryDate || new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      quantity: data.quantity || 0,
      unit: data.unit || '支',
      temperatureRange: data.temperatureRange || { min: 2, max: 8 },
      storageCondition: data.storageCondition || '2-8℃冷藏保存',
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    mockDrugBatches.unshift(newBatch);
    return handleResponse(newBatch);
  },

  async update(id: string, data: Partial<DrugBatch>): Promise<ApiResponse<DrugBatch | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockDrugBatches.findIndex(b => b.id === id);
    if (index === -1) return handleResponse(null, false, '批次不存在');
    
    mockDrugBatches[index] = {
      ...mockDrugBatches[index],
      ...data,
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockDrugBatches[index]);
  },

  async delete(id: string): Promise<ApiResponse<boolean>> {
    await delay(SIMULATED_DELAY);
    const index = mockDrugBatches.findIndex(b => b.id === id);
    if (index === -1) return handleResponse(false, false, '批次不存在');
    
    mockDrugBatches.splice(index, 1);
    return handleResponse(true);
  }
};

export const temperatureNodeService = {
  async list(params: FilterParams & { orderId?: string, batchId?: string } = {}): Promise<ApiResponse<TemperatureNode[]>> {
    await delay(SIMULATED_DELAY);
    let nodes = [...mockTemperatureNodes];
    
    if (params.orderId) {
      nodes = nodes.filter(n => n.orderId === params.orderId);
    }
    
    if (params.batchId) {
      nodes = nodes.filter(n => n.batchId === params.batchId);
    }
    
    nodes.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    return handleResponse(nodes);
  },

  async get(id: string): Promise<ApiResponse<TemperatureNode | null>> {
    await delay(SIMULATED_DELAY);
    const node = mockTemperatureNodes.find(n => n.id === id) || null;
    return handleResponse(node);
  },

  async create(data: Partial<TemperatureNode>): Promise<ApiResponse<TemperatureNode>> {
    await delay(SIMULATED_DELAY);
    const newNode: TemperatureNode = {
      id: `temp-${Date.now()}`,
      orderId: data.orderId || '',
      batchId: data.batchId,
      temperature: data.temperature || 0,
      timestamp: data.timestamp || new Date().toISOString(),
      location: data.location,
      status: data.status || 'normal',
      sensorId: data.sensorId
    };
    mockTemperatureNodes.unshift(newNode);
    return handleResponse(newNode);
  }
};

export const routeStatusService = {
  async list(params: FilterParams & { orderId?: string } = {}): Promise<ApiResponse<RouteStatus[]>> {
    await delay(SIMULATED_DELAY);
    let routes = [...mockRouteStatuses];
    
    if (params.orderId) {
      routes = routes.filter(r => r.orderId === params.orderId);
    }
    
    routes.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    return handleResponse(routes);
  },

  async get(id: string): Promise<ApiResponse<RouteStatus | null>> {
    await delay(SIMULATED_DELAY);
    const route = mockRouteStatuses.find(r => r.id === id) || null;
    return handleResponse(route);
  },

  async create(data: Partial<RouteStatus>): Promise<ApiResponse<RouteStatus>> {
    await delay(SIMULATED_DELAY);
    const newRoute: RouteStatus = {
      id: `route-${Date.now()}`,
      orderId: data.orderId || '',
      status: data.status || 'in_transit',
      location: data.location || '',
      timestamp: data.timestamp || new Date().toISOString(),
      description: data.description || '',
      operatorId: data.operatorId,
      operatorName: data.operatorName
    };
    mockRouteStatuses.unshift(newRoute);
    return handleResponse(newRoute);
  }
};

export const temperatureAlarmService = {
  async list(params: FilterParams & { orderId?: string, severity?: string, status?: string } = {}): Promise<ApiResponse<PaginatedResponse<TemperatureAlarm>>> {
    await delay(SIMULATED_DELAY);
    let alarms = [...mockTemperatureAlarms];
    
    if (params.orderId) {
      alarms = alarms.filter(a => a.orderId === params.orderId);
    }
    
    if (params.severity) {
      alarms = alarms.filter(a => a.severity === params.severity);
    }
    
    if (params.status) {
      alarms = alarms.filter(a => a.status === params.status);
    }
    
    alarms.sort((a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime());
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(alarms, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<TemperatureAlarm | null>> {
    await delay(SIMULATED_DELAY);
    const alarm = mockTemperatureAlarms.find(a => a.id === id) || null;
    return handleResponse(alarm);
  },

  async create(data: Partial<TemperatureAlarm>): Promise<ApiResponse<TemperatureAlarm>> {
    await delay(SIMULATED_DELAY);
    const newAlarm: TemperatureAlarm = {
      id: `alarm-${Date.now()}`,
      orderId: data.orderId || '',
      batchId: data.batchId,
      type: data.type || 'over_temperature',
      severity: data.severity || 'major',
      status: data.status || 'active',
      temperature: data.temperature,
      threshold: data.threshold,
      startTime: data.startTime || new Date().toISOString(),
      endTime: data.endTime,
      duration: data.duration,
      acknowledgeTime: data.acknowledgeTime,
      acknowledgeUserId: data.acknowledgeUserId,
      acknowledgeUserName: data.acknowledgeUserName,
      resolvedTime: data.resolvedTime,
      resolvedUserId: data.resolvedUserId,
      resolvedUserName: data.resolvedUserName,
      resolution: data.resolution,
      description: data.description || '',
      createTime: new Date().toISOString()
    };
    mockTemperatureAlarms.unshift(newAlarm);
    return handleResponse(newAlarm);
  },

  async acknowledge(id: string, userId: string, userName: string): Promise<ApiResponse<TemperatureAlarm | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockTemperatureAlarms.findIndex(a => a.id === id);
    if (index === -1) return handleResponse(null, false, '告警不存在');
    
    mockTemperatureAlarms[index] = {
      ...mockTemperatureAlarms[index],
      status: 'acknowledged',
      acknowledgeTime: new Date().toISOString(),
      acknowledgeUserId: userId,
      acknowledgeUserName: userName
    };
    return handleResponse(mockTemperatureAlarms[index]);
  },

  async resolve(id: string, userId: string, userName: string, resolution: string): Promise<ApiResponse<TemperatureAlarm | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockTemperatureAlarms.findIndex(a => a.id === id);
    if (index === -1) return handleResponse(null, false, '告警不存在');
    
    mockTemperatureAlarms[index] = {
      ...mockTemperatureAlarms[index],
      status: 'resolved',
      resolvedTime: new Date().toISOString(),
      resolvedUserId: userId,
      resolvedUserName: userName,
      resolution,
      endTime: new Date().toISOString()
    };
    return handleResponse(mockTemperatureAlarms[index]);
  }
};

export const signOffReviewService = {
  async list(params: FilterParams & { orderId?: string, status?: string } = {}): Promise<ApiResponse<PaginatedResponse<SignOffReview>>> {
    await delay(SIMULATED_DELAY);
    let reviews = [...mockSignOffReviews];
    
    if (params.orderId) {
      reviews = reviews.filter(r => r.orderId === params.orderId);
    }
    
    if (params.status) {
      reviews = reviews.filter(r => r.status === params.status);
    }
    
    reviews.sort((a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime());
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(reviews, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<SignOffReview | null>> {
    await delay(SIMULATED_DELAY);
    const review = mockSignOffReviews.find(r => r.id === id) || null;
    return handleResponse(review);
  },

  async create(data: Partial<SignOffReview>): Promise<ApiResponse<SignOffReview>> {
    await delay(SIMULATED_DELAY);
    const newReview: SignOffReview = {
      id: `sign-${Date.now()}`,
      orderId: data.orderId || '',
      status: data.status || 'pending',
      reviewerId: data.reviewerId || '',
      reviewerName: data.reviewerName || '',
      reviewTime: data.reviewTime,
      comments: data.comments,
      temperatureExceptions: data.temperatureExceptions ?? false,
      packagingIntact: data.packagingIntact ?? true,
      documentationComplete: data.documentationComplete ?? true,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    mockSignOffReviews.unshift(newReview);
    return handleResponse(newReview);
  },

  async approve(id: string, comments?: string): Promise<ApiResponse<SignOffReview | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockSignOffReviews.findIndex(r => r.id === id);
    if (index === -1) return handleResponse(null, false, '复核不存在');
    
    mockSignOffReviews[index] = {
      ...mockSignOffReviews[index],
      status: 'approved',
      reviewTime: new Date().toISOString(),
      comments,
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockSignOffReviews[index]);
  },

  async reject(id: string, comments: string): Promise<ApiResponse<SignOffReview | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockSignOffReviews.findIndex(r => r.id === id);
    if (index === -1) return handleResponse(null, false, '复核不存在');
    
    mockSignOffReviews[index] = {
      ...mockSignOffReviews[index],
      status: 'rejected',
      reviewTime: new Date().toISOString(),
      comments,
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockSignOffReviews[index]);
  }
};

export const rejectionReasonService = {
  async list(params: FilterParams & { orderId?: string, status?: string } = {}): Promise<ApiResponse<PaginatedResponse<RejectionReason>>> {
    await delay(SIMULATED_DELAY);
    let reasons = [...mockRejectionReasons];
    
    if (params.orderId) {
      reasons = reasons.filter(r => r.orderId === params.orderId);
    }
    
    if (params.status) {
      reasons = reasons.filter(r => r.status === params.status);
    }
    
    reasons.sort((a, b) => new Date(b.reportTime).getTime() - new Date(a.reportTime).getTime());
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(reasons, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<RejectionReason | null>> {
    await delay(SIMULATED_DELAY);
    const reason = mockRejectionReasons.find(r => r.id === id) || null;
    return handleResponse(reason);
  },

  async create(data: Partial<RejectionReason>): Promise<ApiResponse<RejectionReason>> {
    await delay(SIMULATED_DELAY);
    const newReason: RejectionReason = {
      id: `reject-${Date.now()}`,
      orderId: data.orderId || '',
      type: data.type || 'other',
      description: data.description || '',
      reportedBy: data.reportedBy || '',
      reporterName: data.reporterName || '',
      reportTime: data.reportTime || new Date().toISOString(),
      images: data.images,
      status: data.status || 'pending',
      handlerId: data.handlerId,
      handlerName: data.handlerName,
      handlingComments: data.handlingComments,
      handlingTime: data.handlingTime
    };
    mockRejectionReasons.unshift(newReason);
    return handleResponse(newReason);
  },

  async handle(id: string, handlerId: string, handlerName: string, handlingComments: string): Promise<ApiResponse<RejectionReason | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockRejectionReasons.findIndex(r => r.id === id);
    if (index === -1) return handleResponse(null, false, '拒收原因不存在');
    
    mockRejectionReasons[index] = {
      ...mockRejectionReasons[index],
      status: 'resolved',
      handlerId,
      handlerName,
      handlingComments,
      handlingTime: new Date().toISOString()
    };
    return handleResponse(mockRejectionReasons[index]);
  }
};

export const qualityControlService = {
  async list(params: FilterParams & { orderId?: string, status?: string } = {}): Promise<ApiResponse<PaginatedResponse<QualityControl>>> {
    await delay(SIMULATED_DELAY);
    let controls = [...mockQualityControls];
    
    if (params.orderId) {
      controls = controls.filter(c => c.orderId === params.orderId);
    }
    
    if (params.status) {
      controls = controls.filter(c => c.status === params.status);
    }
    
    controls.sort((a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime());
    
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    
    return handleResponse(paginate(controls, page, pageSize));
  },

  async get(id: string): Promise<ApiResponse<QualityControl | null>> {
    await delay(SIMULATED_DELAY);
    const control = mockQualityControls.find(c => c.id === id) || null;
    return handleResponse(control);
  },

  async create(data: Partial<QualityControl>): Promise<ApiResponse<QualityControl>> {
    await delay(SIMULATED_DELAY);
    const newControl: QualityControl = {
      id: `qc-${Date.now()}`,
      orderId: data.orderId || '',
      rejectionReasonId: data.rejectionReasonId,
      status: data.status || 'pending',
      investigatorId: data.investigatorId,
      investigatorName: data.investigatorName,
      investigationFindings: data.investigationFindings,
      investigationTime: data.investigationTime,
      decision: data.decision,
      decisionTime: data.decisionTime,
      decisionComments: data.decisionComments,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    mockQualityControls.unshift(newControl);
    return handleResponse(newControl);
  },

  async update(id: string, data: Partial<QualityControl>): Promise<ApiResponse<QualityControl | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockQualityControls.findIndex(c => c.id === id);
    if (index === -1) return handleResponse(null, false, '质控处理不存在');
    
    mockQualityControls[index] = {
      ...mockQualityControls[index],
      ...data,
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockQualityControls[index]);
  },

  async investigate(id: string, investigatorId: string, investigatorName: string, findings: string): Promise<ApiResponse<QualityControl | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockQualityControls.findIndex(c => c.id === id);
    if (index === -1) return handleResponse(null, false, '质控处理不存在');
    
    mockQualityControls[index] = {
      ...mockQualityControls[index],
      status: 'under_review',
      investigatorId,
      investigatorName,
      investigationFindings: findings,
      investigationTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockQualityControls[index]);
  },

  async makeDecision(
    id: string,
    decision: QualityControl['decision'],
    comments: string
  ): Promise<ApiResponse<QualityControl | null>> {
    await delay(SIMULATED_DELAY);
    const index = mockQualityControls.findIndex(c => c.id === id);
    if (index === -1) return handleResponse(null, false, '质控处理不存在');
    
    mockQualityControls[index] = {
      ...mockQualityControls[index],
      status: 'approved',
      decision,
      decisionComments: comments,
      decisionTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    return handleResponse(mockQualityControls[index]);
  }
};

export const userService = {
  async list(): Promise<ApiResponse<User[]>> {
    await delay(SIMULATED_DELAY);
    return handleResponse([...mockUsers]);
  },

  async get(id: string): Promise<ApiResponse<User | null>> {
    await delay(SIMULATED_DELAY);
    const user = mockUsers.find(u => u.id === id) || null;
    return handleResponse(user);
  },

  async getDrivers(): Promise<ApiResponse<User[]>> {
    await delay(SIMULATED_DELAY);
    const drivers = mockUsers.filter(u => u.role === 'driver');
    return handleResponse(drivers);
  }
};
