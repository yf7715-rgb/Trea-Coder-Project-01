export interface Address {
  province: string;
  city: string;
  district: string;
  detail: string;
  latitude?: number;
  longitude?: number;
}

export interface TemperatureThreshold {
  min: number;
  max: number;
}

export interface DeliveryOrder {
  id: string;
  orderNo: string;
  pharmacyName: string;
  warehouseName: string;
  pharmacyAddress: Address;
  warehouseAddress: Address;
  deliveryDate: string;
  deliveryTime: string;
  status: 'pending' | 'in_transit' | 'delivered' | 'received' | 'rejected' | 'completed' | 'cancelled';
  driverId: string;
  driverName: string;
  vehicleNo: string;
  createTime: string;
  updateTime: string;
  description?: string;
  totalQuantity: number;
  alarmCount: number;
  temperatureRange: TemperatureThreshold;
}

export interface DrugBatch {
  id: string;
  batchNo: string;
  orderId: string;
  drugName: string;
  drugCode: string;
  genericName: string;
  manufacturer: string;
  specification: string;
  batchNumber: string;
  productionDate: string;
  expiryDate: string;
  quantity: number;
  unit: string;
  temperatureRange: TemperatureThreshold;
  storageCondition: string;
  createTime: string;
  updateTime: string;
}

export interface TemperatureNode {
  id: string;
  orderId: string;
  batchId?: string;
  temperature: number;
  timestamp: string;
  location?: string;
  status: 'normal' | 'low' | 'high';
  sensorId?: string;
}

export interface RouteStatus {
  id: string;
  orderId: string;
  status: 'warehouse_out' | 'in_transit' | 'checkpoint' | 'arriving' | 'delivered';
  location: string;
  timestamp: string;
  description: string;
  operatorId?: string;
  operatorName?: string;
  latitude?: number;
  longitude?: number;
}

export interface TemperatureAlarm {
  id: string;
  orderId: string;
  batchId?: string;
  type: 'over_temperature' | 'under_temperature' | 'sensor_failure' | 'door_open' | 'power_loss';
  severity: 'critical' | 'major' | 'minor';
  status: 'active' | 'acknowledged' | 'resolved';
  temperature?: number;
  threshold?: TemperatureThreshold;
  startTime: string;
  endTime?: string;
  duration?: number;
  acknowledgeTime?: string;
  acknowledgeUserId?: string;
  acknowledgeUserName?: string;
  resolvedTime?: string;
  resolvedUserId?: string;
  resolvedUserName?: string;
  resolution?: string;
  description: string;
  createTime: string;
}

export interface SignOffReview {
  id: string;
  orderId: string;
  status: 'pending' | 'approved' | 'rejected' | 'disputed';
  reviewerId: string;
  reviewerName: string;
  reviewTime?: string;
  comments?: string;
  temperatureExceptions?: boolean;
  packagingIntact?: boolean;
  documentationComplete?: boolean;
  createTime: string;
  updateTime: string;
}

export interface RejectionReason {
  id: string;
  orderId: string;
  type: 'temperature_issue' | 'packaging_damage' | 'drug_damage' | 'wrong_drug' | 'wrong_quantity' | 'expired' | 'other';
  description: string;
  reportedBy: string;
  reporterName: string;
  reportTime: string;
  images?: string[];
  status: 'pending' | 'reviewing' | 'resolved';
  handlerId?: string;
  handlerName?: string;
  handlingComments?: string;
  handlingTime?: string;
}

export interface QualityControl {
  id: string;
  orderId: string;
  rejectionReasonId?: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  investigatorId?: string;
  investigatorName?: string;
  investigationFindings?: string;
  investigationTime?: string;
  decision?: 'return_to_warehouse' | 'destroy' | 'use_as_is' | 'further_testing' | 'return_to_supplier';
  decisionTime?: string;
  decisionComments?: string;
  createTime: string;
  updateTime: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'dispatcher' | 'driver' | 'pharmacist' | 'quality_control';
  phone?: string;
  email?: string;
  avatar?: string;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FilterParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}
