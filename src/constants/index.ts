import { UserRole, DefectType, RiskLevel, DefectStatus, InspectionStatus, WorkOrderStatus, RoadClosureImpact } from '@/types';

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.INSPECTOR]: '巡检员',
  [UserRole.MAINTENANCE_TEAM]: '养护队',
  [UserRole.DISPATCHER]: '调度员',
  [UserRole.ADMIN]: '管理员',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.INSPECTOR]: 'blue',
  [UserRole.MAINTENANCE_TEAM]: 'green',
  [UserRole.DISPATCHER]: 'purple',
  [UserRole.ADMIN]: 'red',
};

export const DEFECT_TYPE_LABELS: Record<DefectType, string> = {
  [DefectType.POTHOLE]: '坑槽',
  [DefectType.MANHOLE]: '井盖',
  [DefectType.CRACK]: '裂缝',
  [DefectType.SINKAGE]: '沉降',
  [DefectType.OBSTRUCTION]: '障碍物',
  [DefectType.DRAINAGE]: '排水问题',
  [DefectType.SIGNAGE]: '交通标志',
  [DefectType.OTHER]: '其他',
};

export const DEFECT_TYPE_OPTIONS = Object.entries(DEFECT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  [RiskLevel.LOW]: '低风险',
  [RiskLevel.MEDIUM]: '中风险',
  [RiskLevel.HIGH]: '高风险',
  [RiskLevel.CRITICAL]: '紧急',
};

export const RISK_LEVEL_COLORS: Record<RiskLevel, string> = {
  [RiskLevel.LOW]: 'default',
  [RiskLevel.MEDIUM]: 'blue',
  [RiskLevel.HIGH]: 'orange',
  [RiskLevel.CRITICAL]: 'red',
};

export const RISK_LEVEL_OPTIONS = Object.entries(RISK_LEVEL_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const DEFECT_STATUS_LABELS: Record<DefectStatus, string> = {
  [DefectStatus.REPORTED]: '已上报',
  [DefectStatus.CONFIRMED]: '已确认',
  [DefectStatus.ASSIGNED]: '已派单',
  [DefectStatus.IN_REPAIR]: '维修中',
  [DefectStatus.AWAITING_ACCEPTANCE]: '待验收',
  [DefectStatus.ACCEPTED]: '已验收',
  [DefectStatus.REJECTED]: '已驳回',
  [DefectStatus.CLOSED]: '已关闭',
};

export const DEFECT_STATUS_COLORS: Record<DefectStatus, string> = {
  [DefectStatus.REPORTED]: 'default',
  [DefectStatus.CONFIRMED]: 'processing',
  [DefectStatus.ASSIGNED]: 'blue',
  [DefectStatus.IN_REPAIR]: 'orange',
  [DefectStatus.AWAITING_ACCEPTANCE]: 'gold',
  [DefectStatus.ACCEPTED]: 'success',
  [DefectStatus.REJECTED]: 'error',
  [DefectStatus.CLOSED]: 'default',
};

export const DEFECT_STATUS_OPTIONS = Object.entries(DEFECT_STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const INSPECTION_STATUS_LABELS: Record<InspectionStatus, string> = {
  [InspectionStatus.PENDING]: '待开始',
  [InspectionStatus.IN_PROGRESS]: '进行中',
  [InspectionStatus.COMPLETED]: '已完成',
  [InspectionStatus.CANCELLED]: '已取消',
};

export const INSPECTION_STATUS_COLORS: Record<InspectionStatus, string> = {
  [InspectionStatus.PENDING]: 'default',
  [InspectionStatus.IN_PROGRESS]: 'processing',
  [InspectionStatus.COMPLETED]: 'success',
  [InspectionStatus.CANCELLED]: 'error',
};

export const INSPECTION_STATUS_OPTIONS = Object.entries(INSPECTION_STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const WORK_ORDER_STATUS_LABELS: Record<string, string> = {
  [WorkOrderStatus.PENDING]: '待分配',
  [WorkOrderStatus.ASSIGNED]: '已分配',
  [WorkOrderStatus.IN_PROGRESS]: '维修中',
  [WorkOrderStatus.COMPLETED]: '已完成',
  [WorkOrderStatus.ACCEPTED]: '已验收',
  [WorkOrderStatus.REJECTED]: '已驳回',
  [WorkOrderStatus.CANCELLED]: '已取消',
};

export const WORK_ORDER_STATUS_COLORS: Record<string, string> = {
  [WorkOrderStatus.PENDING]: 'default',
  [WorkOrderStatus.ASSIGNED]: 'blue',
  [WorkOrderStatus.IN_PROGRESS]: 'orange',
  [WorkOrderStatus.COMPLETED]: 'gold',
  [WorkOrderStatus.ACCEPTED]: 'success',
  [WorkOrderStatus.REJECTED]: 'error',
  [WorkOrderStatus.CANCELLED]: 'default',
};

export const WORK_ORDER_STATUS_OPTIONS = Object.entries(WORK_ORDER_STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const CLOSURE_IMPACT_LABELS: Record<RoadClosureImpact, string> = {
  [RoadClosureImpact.NONE]: '无影响',
  [RoadClosureImpact.PARTIAL]: '半幅封闭',
  [RoadClosureImpact.FULL]: '全幅封闭',
};

export const CLOSURE_IMPACT_COLORS: Record<RoadClosureImpact, string> = {
  [RoadClosureImpact.NONE]: 'success',
  [RoadClosureImpact.PARTIAL]: 'orange',
  [RoadClosureImpact.FULL]: 'red',
};

export const CLOSURE_IMPACT_OPTIONS = Object.entries(CLOSURE_IMPACT_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const WORK_ORDER_PRIORITY_LABELS: Record<string, string> = {
  [RiskLevel.LOW]: '低优先级',
  [RiskLevel.MEDIUM]: '中优先级',
  [RiskLevel.HIGH]: '高优先级',
  [RiskLevel.CRITICAL]: '紧急',
};

export const WORK_ORDER_PRIORITY_COLORS: Record<string, string> = {
  [RiskLevel.LOW]: 'default',
  [RiskLevel.MEDIUM]: 'blue',
  [RiskLevel.HIGH]: 'orange',
  [RiskLevel.CRITICAL]: 'red',
};

export const ROAD_TYPE_OPTIONS = [
  { value: '主干道', label: '主干道' },
  { value: '次干道', label: '次干道' },
  { value: '支路', label: '支路' },
  { value: '快速路', label: '快速路' },
  { value: '环城路', label: '环城路' },
  { value: '环湖路', label: '环湖路' },
  { value: '工业区道路', label: '工业区道路' },
];
