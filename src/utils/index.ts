import type { DeliveryOrder, TemperatureAlarm, SignOffReview, RejectionReason, QualityControl, RouteStatus, TemperatureNode } from '@/types';

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function getOrderStatusLabel(status: DeliveryOrder['status']): string {
  const labels: Record<DeliveryOrder['status'], string> = {
    pending: '待发货',
    in_transit: '运输中',
    delivered: '已送达',
    received: '已签收',
    rejected: '已拒收',
    completed: '已完成',
    cancelled: '已取消'
  };
  return labels[status];
}

export function getOrderStatusBadgeClass(status: DeliveryOrder['status']): string {
  const classes: Record<DeliveryOrder['status'], string> = {
    pending: 'badge-info',
    in_transit: 'badge-warning',
    delivered: 'badge-purple',
    received: 'badge-success',
    rejected: 'badge-danger',
    completed: 'badge-success',
    cancelled: 'badge-gray'
  };
  return classes[status];
}

export function getAlarmTypeLabel(type: TemperatureAlarm['type']): string {
  const labels: Record<TemperatureAlarm['type'], string> = {
    over_temperature: '温度超限',
    under_temperature: '温度过低',
    sensor_failure: '传感器故障',
    door_open: '车门异常',
    power_loss: '电源故障'
  };
  return labels[type];
}

export function getAlarmSeverityLabel(severity: TemperatureAlarm['severity']): string {
  const labels: Record<TemperatureAlarm['severity'], string> = {
    critical: '严重',
    major: '重要',
    minor: '一般'
  };
  return labels[severity];
}

export function getAlarmSeverityBadgeClass(severity: TemperatureAlarm['severity']): string {
  const classes: Record<TemperatureAlarm['severity'], string> = {
    critical: 'badge-danger',
    major: 'badge-warning',
    minor: 'badge-info'
  };
  return classes[severity];
}

export function getAlarmStatusLabel(status: TemperatureAlarm['status']): string {
  const labels: Record<TemperatureAlarm['status'], string> = {
    active: '待处理',
    acknowledged: '已确认',
    resolved: '已解决'
  };
  return labels[status];
}

export function getAlarmStatusBadgeClass(status: TemperatureAlarm['status']): string {
  const classes: Record<TemperatureAlarm['status'], string> = {
    active: 'badge-danger',
    acknowledged: 'badge-warning',
    resolved: 'badge-success'
  };
  return classes[status];
}

export function getSignOffStatusLabel(status: SignOffReview['status']): string {
  const labels: Record<SignOffReview['status'], string> = {
    pending: '待复核',
    approved: '已通过',
    rejected: '已驳回',
    disputed: '有争议'
  };
  return labels[status];
}

export function getSignOffStatusBadgeClass(status: SignOffReview['status']): string {
  const classes: Record<SignOffReview['status'], string> = {
    pending: 'badge-info',
    approved: 'badge-success',
    rejected: 'badge-danger',
    disputed: 'badge-warning'
  };
  return classes[status];
}

export function getRejectionTypeLabel(type: RejectionReason['type']): string {
  const labels: Record<RejectionReason['type'], string> = {
    temperature_issue: '温度异常',
    packaging_damage: '包装破损',
    drug_damage: '药品损坏',
    wrong_drug: '药品错误',
    wrong_quantity: '数量不符',
    expired: '药品过期',
    other: '其他原因'
  };
  return labels[type];
}

export function getRejectionStatusLabel(status: RejectionReason['status']): string {
  const labels: Record<RejectionReason['status'], string> = {
    pending: '待处理',
    reviewing: '处理中',
    resolved: '已处理'
  };
  return labels[status];
}

export function getRejectionStatusBadgeClass(status: RejectionReason['status']): string {
  const classes: Record<RejectionReason['status'], string> = {
    pending: 'badge-warning',
    reviewing: 'badge-info',
    resolved: 'badge-success'
  };
  return classes[status];
}

export function getQCStatusLabel(status: QualityControl['status']): string {
  const labels: Record<QualityControl['status'], string> = {
    pending: '待调查',
    under_review: '调查中',
    approved: '已处理',
    rejected: '已驳回'
  };
  return labels[status];
}

export function getQCStatusBadgeClass(status: QualityControl['status']): string {
  const classes: Record<QualityControl['status'], string> = {
    pending: 'badge-info',
    under_review: 'badge-warning',
    approved: 'badge-success',
    rejected: 'badge-danger'
  };
  return classes[status];
}

export function getQCDecisionLabel(decision: QualityControl['decision']): string {
  const labels: Record<NonNullable<QualityControl['decision']>, string> = {
    return_to_warehouse: '退回仓库',
    destroy: '销毁处理',
    use_as_is: '照常使用',
    further_testing: '进一步检测',
    return_to_supplier: '退回供应商'
  };
  return decision ? labels[decision] : '';
}

export function getRouteStatusLabel(status: RouteStatus['status']): string {
  const labels: Record<RouteStatus['status'], string> = {
    warehouse_out: '已出库',
    in_transit: '运输中',
    checkpoint: '检查点',
    arriving: '即将到达',
    delivered: '已送达'
  };
  return labels[status];
}

export function getTemperatureStatusClass(status: TemperatureNode['status']): string {
  const classes: Record<TemperatureNode['status'], string> = {
    normal: 'badge-success',
    low: 'badge-warning',
    high: 'badge-danger'
  };
  return classes[status];
}

export function getTemperatureStatusLabel(status: TemperatureNode['status']): string {
  const labels: Record<TemperatureNode['status'], string> = {
    normal: '正常',
    low: '偏低',
    high: '偏高'
  };
  return labels[status];
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatAddress(address: { province: string; city: string; district: string; detail: string }): string {
  return `${address.province}${address.city}${address.district}${address.detail}`;
}

export function calculateDurationMinutes(start: string, end: string): number {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60));
}
