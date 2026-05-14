export const UserRole = {
  INSPECTOR: 'INSPECTOR',
  MAINTENANCE_TEAM: 'MAINTENANCE_TEAM',
  DISPATCHER: 'DISPATCHER',
  ADMIN: 'ADMIN',
} as const;
export type UserRole = typeof UserRole[keyof typeof UserRole];

export const InspectionStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type InspectionStatus = typeof InspectionStatus[keyof typeof InspectionStatus];

export const DefectType = {
  POTHOLE: 'POTHOLE',
  MANHOLE: 'MANHOLE',
  CRACK: 'CRACK',
  SINKAGE: 'SINKAGE',
  OBSTRUCTION: 'OBSTRUCTION',
  DRAINAGE: 'DRAINAGE',
  SIGNAGE: 'SIGNAGE',
  OTHER: 'OTHER',
} as const;
export type DefectType = typeof DefectType[keyof typeof DefectType];

export const RiskLevel = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;
export type RiskLevel = typeof RiskLevel[keyof typeof RiskLevel];

export const DefectStatus = {
  REPORTED: 'REPORTED',
  CONFIRMED: 'CONFIRMED',
  ASSIGNED: 'ASSIGNED',
  IN_REPAIR: 'IN_REPAIR',
  AWAITING_ACCEPTANCE: 'AWAITING_ACCEPTANCE',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CLOSED: 'CLOSED',
} as const;
export type DefectStatus = typeof DefectStatus[keyof typeof DefectStatus];

export const WorkOrderStatus = {
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
} as const;
export type WorkOrderStatus = typeof WorkOrderStatus[keyof typeof WorkOrderStatus];

export const RoadClosureImpact = {
  NONE: 'NONE',
  PARTIAL: 'PARTIAL',
  FULL: 'FULL',
} as const;
export type RoadClosureImpact = typeof RoadClosureImpact[keyof typeof RoadClosureImpact];
