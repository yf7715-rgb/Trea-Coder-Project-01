import type {
  DeliveryOrder,
  DrugBatch,
  TemperatureNode,
  RouteStatus,
  TemperatureAlarm,
  SignOffReview,
  RejectionReason,
  QualityControl,
  User
} from '@/types';

export const mockUsers: User[] = [
  {
    id: 'user-001',
    username: 'dispatcher1',
    name: '张明',
    role: 'dispatcher',
    phone: '13800138001',
    email: 'zhangming@pharmacy.com'
  },
  {
    id: 'user-002',
    username: 'driver1',
    name: '李强',
    role: 'driver',
    phone: '13800138002',
    email: 'liqiang@logistics.com'
  },
  {
    id: 'user-003',
    username: 'driver2',
    name: '王师傅',
    role: 'driver',
    phone: '13800138003',
    email: 'wangshifu@logistics.com'
  },
  {
    id: 'user-004',
    username: 'pharmacist1',
    name: '陈药师',
    role: 'pharmacist',
    phone: '13800138004',
    email: 'chenys@hospital.com'
  },
  {
    id: 'user-005',
    username: 'qc1',
    name: '刘质控',
    role: 'quality_control',
    phone: '13800138005',
    email: 'liuzk@quality.com'
  }
];

export const mockDeliveryOrders: DeliveryOrder[] = [
  {
    id: 'order-001',
    orderNo: 'PS20240510001',
    pharmacyName: '北京市协和医院药房',
    warehouseName: '中央药品冷藏库A区',
    pharmacyAddress: {
      province: '北京市',
      city: '北京市',
      district: '东城区',
      detail: '东单北大街53号',
      latitude: 39.9188,
      longitude: 116.4118
    },
    warehouseAddress: {
      province: '北京市',
      city: '北京市',
      district: '朝阳区',
      detail: '建国门外大街1号',
      latitude: 39.9142,
      longitude: 116.4531
    },
    deliveryDate: '2024-05-10',
    deliveryTime: '08:00-12:00',
    status: 'in_transit',
    driverId: 'user-002',
    driverName: '李强',
    vehicleNo: '京A12345',
    createTime: '2024-05-10T06:00:00',
    updateTime: '2024-05-10T09:30:00',
    description: '急救药品紧急配送',
    totalQuantity: 150,
    alarmCount: 1,
    temperatureRange: { min: 2, max: 8 }
  },
  {
    id: 'order-002',
    orderNo: 'PS20240510002',
    pharmacyName: '北京儿童医院药房',
    warehouseName: '中央药品冷藏库B区',
    pharmacyAddress: {
      province: '北京市',
      city: '北京市',
      district: '西城区',
      detail: '南礼士路56号',
      latitude: 39.9142,
      longitude: 116.3516
    },
    warehouseAddress: {
      province: '北京市',
      city: '北京市',
      district: '海淀区',
      detail: '中关村大街1号',
      latitude: 39.9842,
      longitude: 116.3066
    },
    deliveryDate: '2024-05-10',
    deliveryTime: '13:00-17:00',
    status: 'pending',
    driverId: 'user-003',
    driverName: '王师傅',
    vehicleNo: '京B67890',
    createTime: '2024-05-10T07:00:00',
    updateTime: '2024-05-10T07:00:00',
    totalQuantity: 80,
    alarmCount: 0,
    temperatureRange: { min: 2, max: 8 }
  },
  {
    id: 'order-003',
    orderNo: 'PS20240509003',
    pharmacyName: '北京301医院药房',
    warehouseName: '中央药品冷藏库C区',
    pharmacyAddress: {
      province: '北京市',
      city: '北京市',
      district: '海淀区',
      detail: '复兴路28号',
      latitude: 39.9088,
      longitude: 116.2887
    },
    warehouseAddress: {
      province: '北京市',
      city: '北京市',
      district: '丰台区',
      detail: '丰台路1号',
      latitude: 39.8582,
      longitude: 116.2830
    },
    deliveryDate: '2024-05-09',
    deliveryTime: '09:00-13:00',
    status: 'completed',
    driverId: 'user-002',
    driverName: '李强',
    vehicleNo: '京A12345',
    createTime: '2024-05-09T06:00:00',
    updateTime: '2024-05-09T14:30:00',
    totalQuantity: 200,
    alarmCount: 0,
    temperatureRange: { min: 2, max: 8 }
  },
  {
    id: 'order-004',
    orderNo: 'PS20240509004',
    pharmacyName: '北京天坛医院药房',
    warehouseName: '中央药品冷藏库A区',
    pharmacyAddress: {
      province: '北京市',
      city: '北京市',
      district: '丰台区',
      detail: '南四环西路119号',
      latitude: 39.8125,
      longitude: 116.2967
    },
    warehouseAddress: {
      province: '北京市',
      city: '北京市',
      district: '朝阳区',
      detail: '建国门外大街1号',
      latitude: 39.9142,
      longitude: 116.4531
    },
    deliveryDate: '2024-05-09',
    deliveryTime: '10:00-14:00',
    status: 'rejected',
    driverId: 'user-003',
    driverName: '王师傅',
    vehicleNo: '京B67890',
    createTime: '2024-05-09T08:00:00',
    updateTime: '2024-05-09T15:00:00',
    totalQuantity: 120,
    alarmCount: 2,
    temperatureRange: { min: -20, max: -15 }
  },
  {
    id: 'order-005',
    orderNo: 'PS20240508005',
    pharmacyName: '北京积水潭医院药房',
    warehouseName: '中央药品冷藏库B区',
    pharmacyAddress: {
      province: '北京市',
      city: '北京市',
      district: '西城区',
      detail: '新街口东街31号',
      latitude: 39.9540,
      longitude: 116.3742
    },
    warehouseAddress: {
      province: '北京市',
      city: '北京市',
      district: '海淀区',
      detail: '中关村大街1号',
      latitude: 39.9842,
      longitude: 116.3066
    },
    deliveryDate: '2024-05-08',
    deliveryTime: '08:00-12:00',
    status: 'delivered',
    driverId: 'user-002',
    driverName: '李强',
    vehicleNo: '京A12345',
    createTime: '2024-05-08T06:00:00',
    updateTime: '2024-05-08T11:00:00',
    totalQuantity: 90,
    alarmCount: 0,
    temperatureRange: { min: 2, max: 8 }
  }
];

export const mockDrugBatches: DrugBatch[] = [
  {
    id: 'batch-001',
    batchNo: 'B20240510001',
    orderId: 'order-001',
    drugName: '重组人胰岛素注射液',
    drugCode: 'Y001',
    genericName: 'Insulin Injection',
    manufacturer: '诺和诺德制药',
    specification: '3ml:300IU',
    batchNumber: '20240101',
    productionDate: '2024-01-15',
    expiryDate: '2026-01-14',
    quantity: 50,
    unit: '支',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-10T06:00:00',
    updateTime: '2024-05-10T06:00:00'
  },
  {
    id: 'batch-002',
    batchNo: 'B20240510002',
    orderId: 'order-001',
    drugName: '注射用头孢曲松钠',
    drugCode: 'Y002',
    genericName: 'Ceftriaxone Sodium for Injection',
    manufacturer: '罗氏制药',
    specification: '1g/支',
    batchNumber: '20240201',
    productionDate: '2024-02-01',
    expiryDate: '2026-01-31',
    quantity: 100,
    unit: '支',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-10T06:00:00',
    updateTime: '2024-05-10T06:00:00'
  },
  {
    id: 'batch-003',
    batchNo: 'B20240510003',
    orderId: 'order-002',
    drugName: '盐酸吗啡注射液',
    drugCode: 'Y003',
    genericName: 'Morphine Hydrochloride Injection',
    manufacturer: '东北制药',
    specification: '1ml:10mg',
    batchNumber: '20240115',
    productionDate: '2024-01-15',
    expiryDate: '2025-01-14',
    quantity: 80,
    unit: '支',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-10T07:00:00',
    updateTime: '2024-05-10T07:00:00'
  },
  {
    id: 'batch-004',
    batchNo: 'B20240509004',
    orderId: 'order-003',
    drugName: '紫杉醇注射液',
    drugCode: 'Y004',
    genericName: 'Paclitaxel Injection',
    manufacturer: '百时美施贵宝',
    specification: '5ml:30mg',
    batchNumber: '20240101',
    productionDate: '2024-01-15',
    expiryDate: '2026-01-14',
    quantity: 30,
    unit: '支',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-09T06:00:00',
    updateTime: '2024-05-09T06:00:00'
  },
  {
    id: 'batch-005',
    batchNo: 'B20240509005',
    orderId: 'order-003',
    drugName: '白蛋白注射液',
    drugCode: 'Y005',
    genericName: 'Albumin Injection',
    manufacturer: '华兰生物',
    specification: '50ml:10g',
    batchNumber: '20240201',
    productionDate: '2024-02-01',
    expiryDate: '2026-01-31',
    quantity: 170,
    unit: '瓶',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-09T06:00:00',
    updateTime: '2024-05-09T06:00:00'
  },
  {
    id: 'batch-006',
    batchNo: 'B20240509006',
    orderId: 'order-004',
    drugName: '重组人干扰素',
    drugCode: 'Y006',
    genericName: 'Recombinant Human Interferon',
    manufacturer: '深圳海王',
    specification: '300万IU',
    batchNumber: '20240101',
    productionDate: '2024-01-15',
    expiryDate: '2026-01-14',
    quantity: 120,
    unit: '支',
    temperatureRange: { min: -20, max: -15 },
    storageCondition: '-15~-20℃冷冻保存',
    createTime: '2024-05-09T08:00:00',
    updateTime: '2024-05-09T08:00:00'
  },
  {
    id: 'batch-007',
    batchNo: 'B20240508007',
    orderId: 'order-005',
    drugName: '阿奇霉素注射液',
    drugCode: 'Y007',
    genericName: 'Azithromycin Injection',
    manufacturer: '辉瑞制药',
    specification: '0.5g/支',
    batchNumber: '20240101',
    productionDate: '2024-01-15',
    expiryDate: '2026-01-14',
    quantity: 90,
    unit: '支',
    temperatureRange: { min: 2, max: 8 },
    storageCondition: '2-8℃冷藏保存',
    createTime: '2024-05-08T06:00:00',
    updateTime: '2024-05-08T06:00:00'
  }
];

export const mockTemperatureNodes: TemperatureNode[] = [
  { id: 'temp-001', orderId: 'order-001', temperature: 5.2, timestamp: '2024-05-10T08:00:00', status: 'normal', sensorId: 'S001' },
  { id: 'temp-002', orderId: 'order-001', temperature: 4.8, timestamp: '2024-05-10T08:30:00', status: 'normal', sensorId: 'S001' },
  { id: 'temp-003', orderId: 'order-001', temperature: 5.5, timestamp: '2024-05-10T09:00:00', status: 'normal', sensorId: 'S001' },
  { id: 'temp-004', orderId: 'order-001', temperature: 12.3, timestamp: '2024-05-10T09:15:00', status: 'high', sensorId: 'S001' },
  { id: 'temp-005', orderId: 'order-001', temperature: 6.2, timestamp: '2024-05-10T09:30:00', status: 'normal', sensorId: 'S001' },
  { id: 'temp-006', orderId: 'order-004', temperature: -18.5, timestamp: '2024-05-09T10:00:00', status: 'normal', sensorId: 'S002' },
  { id: 'temp-007', orderId: 'order-004', temperature: -17.8, timestamp: '2024-05-09T10:30:00', status: 'normal', sensorId: 'S002' },
  { id: 'temp-008', orderId: 'order-004', temperature: -8.2, timestamp: '2024-05-09T11:00:00', status: 'high', sensorId: 'S002' },
  { id: 'temp-009', orderId: 'order-004', temperature: -5.5, timestamp: '2024-05-09T11:30:00', status: 'high', sensorId: 'S002' },
  { id: 'temp-010', orderId: 'order-004', temperature: -16.0, timestamp: '2024-05-09T12:00:00', status: 'normal', sensorId: 'S002' }
];

export const mockRouteStatuses: RouteStatus[] = [
  {
    id: 'route-001',
    orderId: 'order-001',
    status: 'warehouse_out',
    location: '中央药品冷藏库A区',
    timestamp: '2024-05-10T08:00:00',
    description: '货物出库完成，开始配送',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-002',
    orderId: 'order-001',
    status: 'in_transit',
    location: '建国门桥',
    timestamp: '2024-05-10T08:30:00',
    description: '正常行驶中',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-003',
    orderId: 'order-001',
    status: 'checkpoint',
    location: '东单北大街',
    timestamp: '2024-05-10T09:00:00',
    description: '温度检查点，温度正常',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-004',
    orderId: 'order-001',
    status: 'in_transit',
    location: '东单北大街53号附近',
    timestamp: '2024-05-10T09:30:00',
    description: '接近目的地',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-005',
    orderId: 'order-003',
    status: 'warehouse_out',
    location: '中央药品冷藏库C区',
    timestamp: '2024-05-09T09:00:00',
    description: '货物出库完成，开始配送',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-006',
    orderId: 'order-003',
    status: 'in_transit',
    location: '五棵松桥',
    timestamp: '2024-05-09T10:30:00',
    description: '正常行驶中',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-007',
    orderId: 'order-003',
    status: 'delivered',
    location: '北京301医院药房',
    timestamp: '2024-05-09T11:00:00',
    description: '货物送达，等待签收',
    operatorId: 'user-002',
    operatorName: '李强'
  },
  {
    id: 'route-008',
    orderId: 'order-003',
    status: 'delivered',
    location: '北京301医院药房',
    timestamp: '2024-05-09T14:30:00',
    description: '签收完成',
    operatorId: 'user-004',
    operatorName: '陈药师'
  }
];

export const mockTemperatureAlarms: TemperatureAlarm[] = [
  {
    id: 'alarm-001',
    orderId: 'order-001',
    type: 'over_temperature',
    severity: 'major',
    status: 'acknowledged',
    temperature: 12.3,
    threshold: { min: 2, max: 8 },
    startTime: '2024-05-10T09:15:00',
    endTime: '2024-05-10T09:25:00',
    duration: 10,
    acknowledgeTime: '2024-05-10T09:20:00',
    acknowledgeUserId: 'user-001',
    acknowledgeUserName: '张明',
    resolvedTime: '2024-05-10T09:30:00',
    resolvedUserId: 'user-002',
    resolvedUserName: '李强',
    resolution: '冷藏柜门意外打开，已及时关闭并检查温度恢复正常',
    description: '温度超过上限，实际温度12.3℃，持续约10分钟',
    createTime: '2024-05-10T09:15:00'
  },
  {
    id: 'alarm-002',
    orderId: 'order-004',
    type: 'over_temperature',
    severity: 'critical',
    status: 'resolved',
    temperature: -5.5,
    threshold: { min: -20, max: -15 },
    startTime: '2024-05-09T11:00:00',
    endTime: '2024-05-09T12:00:00',
    duration: 60,
    acknowledgeTime: '2024-05-09T11:10:00',
    acknowledgeUserId: 'user-001',
    acknowledgeUserName: '张明',
    resolvedTime: '2024-05-09T12:00:00',
    resolvedUserId: 'user-003',
    resolvedUserName: '王师傅',
    resolution: '冷藏设备故障，已联系维修人员，温度已恢复正常',
    description: '冷冻药品温度异常升高至-5.5℃，持续约60分钟',
    createTime: '2024-05-09T11:00:00'
  },
  {
    id: 'alarm-003',
    orderId: 'order-004',
    type: 'door_open',
    severity: 'minor',
    status: 'resolved',
    startTime: '2024-05-09T11:30:00',
    endTime: '2024-05-09T11:35:00',
    duration: 5,
    acknowledgeTime: '2024-05-09T11:32:00',
    acknowledgeUserId: 'user-001',
    acknowledgeUserName: '张明',
    resolvedTime: '2024-05-09T11:35:00',
    resolvedUserId: 'user-003',
    resolvedUserName: '王师傅',
    resolution: '车门已关闭',
    description: '冷藏车车门打开时间过长',
    createTime: '2024-05-09T11:30:00'
  }
];

export const mockSignOffReviews: SignOffReview[] = [
  {
    id: 'sign-001',
    orderId: 'order-003',
    status: 'approved',
    reviewerId: 'user-004',
    reviewerName: '陈药师',
    reviewTime: '2024-05-09T14:00:00',
    comments: '药品包装完好，温度记录正常，予以签收',
    temperatureExceptions: false,
    packagingIntact: true,
    documentationComplete: true,
    createTime: '2024-05-09T11:00:00',
    updateTime: '2024-05-09T14:00:00'
  },
  {
    id: 'sign-002',
    orderId: 'order-004',
    status: 'rejected',
    reviewerId: 'user-004',
    reviewerName: '陈药师',
    reviewTime: '2024-05-09T15:00:00',
    comments: '温度记录显示有超温情况，需要进一步核实',
    temperatureExceptions: true,
    packagingIntact: true,
    documentationComplete: true,
    createTime: '2024-05-09T12:00:00',
    updateTime: '2024-05-09T15:00:00'
  },
  {
    id: 'sign-003',
    orderId: 'order-005',
    status: 'pending',
    reviewerId: 'user-004',
    reviewerName: '陈药师',
    temperatureExceptions: false,
    packagingIntact: true,
    documentationComplete: true,
    createTime: '2024-05-08T11:00:00',
    updateTime: '2024-05-08T11:00:00'
  }
];

export const mockRejectionReasons: RejectionReason[] = [
  {
    id: 'reject-001',
    orderId: 'order-004',
    type: 'temperature_issue',
    description: '运输过程中温度超过规定范围，最高温度达到-5.5℃，持续约60分钟，可能影响药品质量',
    reportedBy: 'user-004',
    reporterName: '陈药师',
    reportTime: '2024-05-09T15:00:00',
    status: 'resolved',
    handlerId: 'user-005',
    handlerName: '刘质控',
    handlingComments: '已完成质控调查，建议退回仓库进行进一步质量评估',
    handlingTime: '2024-05-10T10:00:00'
  }
];

export const mockQualityControls: QualityControl[] = [
  {
    id: 'qc-001',
    orderId: 'order-004',
    rejectionReasonId: 'reject-001',
    status: 'approved',
    investigatorId: 'user-005',
    investigatorName: '刘质控',
    investigationFindings: '经调查，运输过程中冷藏设备出现故障，导致温度异常升高约60分钟。该批次药品为重组人干扰素，需严格冷冻保存。虽然设备已修复，但温度异常持续时间较长，存在质量风险。',
    investigationTime: '2024-05-10T09:00:00',
    decision: 'return_to_warehouse',
    decisionTime: '2024-05-10T10:00:00',
    decisionComments: '建议退回仓库进行进一步质量检测，确认药品质量是否受影响后再做处理。',
    createTime: '2024-05-09T16:00:00',
    updateTime: '2024-05-10T10:00:00'
  }
];
