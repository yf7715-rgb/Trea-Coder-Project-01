export type Role = "GENERAL_PRACTITIONER" | "SPECIALIST_NURSE" | "ADMIN";
export type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY";
export type ReferralStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING_REVIEW"
  | "NEEDS_MORE_INFO"
  | "ACCEPTED"
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";
export type Specialty =
  | "CARDIOLOGY"
  | "NEUROLOGY"
  | "ORTHOPEDICS"
  | "PEDIATRICS"
  | "GYNECOLOGY"
  | "DERMATOLOGY"
  | "OPHTHALMOLOGY"
  | "ENT"
  | "GASTROENTEROLOGY"
  | "UROLOGY";

export const URGENCY_LEVEL_LABELS: Record<UrgencyLevel, string> = {
  LOW: "低",
  MEDIUM: "中",
  HIGH: "高",
  EMERGENCY: "紧急",
};

export const URGENCY_LEVEL_COLORS: Record<UrgencyLevel, string> = {
  LOW: "bg-green-100 text-green-800",
  MEDIUM: "bg-yellow-100 text-yellow-800",
  HIGH: "bg-orange-100 text-orange-800",
  EMERGENCY: "bg-red-100 text-red-800",
};

export const URGENCY_LEVEL_TAG_COLORS: Record<UrgencyLevel, string> = {
  LOW: "success",
  MEDIUM: "warning",
  HIGH: "orange",
  EMERGENCY: "red",
};

export const REFERRAL_STATUS_LABELS: Record<ReferralStatus, string> = {
  DRAFT: "草稿",
  SUBMITTED: "已提交",
  PENDING_REVIEW: "待审核",
  NEEDS_MORE_INFO: "需补充材料",
  ACCEPTED: "已接收",
  SCHEDULED: "已预约",
  IN_PROGRESS: "诊疗中",
  COMPLETED: "已完成",
  REJECTED: "已拒绝",
  CANCELLED: "已取消",
};

export const REFERRAL_STATUS_COLORS: Record<ReferralStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  SUBMITTED: "bg-blue-100 text-blue-800",
  PENDING_REVIEW: "bg-yellow-100 text-yellow-800",
  NEEDS_MORE_INFO: "bg-orange-100 text-orange-800",
  ACCEPTED: "bg-green-100 text-green-800",
  SCHEDULED: "bg-cyan-100 text-cyan-800",
  IN_PROGRESS: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-zinc-100 text-zinc-800",
};

export const REFERRAL_STATUS_TAG_COLORS: Record<ReferralStatus, string> = {
  DRAFT: "default",
  SUBMITTED: "processing",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  ACCEPTED: "success",
  SCHEDULED: "blue",
  IN_PROGRESS: "processing",
  COMPLETED: "success",
  REJECTED: "error",
  CANCELLED: "default",
};

export const ROLE_LABELS: Record<Role, string> = {
  GENERAL_PRACTITIONER: "全科医生",
  SPECIALIST_NURSE: "专科护士",
  ADMIN: "医务科管理员",
};

export const SPECIALTY_LABELS: Record<Specialty, string> = {
  CARDIOLOGY: "心血管内科",
  NEUROLOGY: "神经内科",
  ORTHOPEDICS: "骨科",
  PEDIATRICS: "儿科",
  GYNECOLOGY: "妇科",
  DERMATOLOGY: "皮肤科",
  OPHTHALMOLOGY: "眼科",
  ENT: "耳鼻喉科",
  GASTROENTEROLOGY: "消化内科",
  UROLOGY: "泌尿外科",
};

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  specialty?: Specialty;
}

export type ApiResponse<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string; details?: unknown };
