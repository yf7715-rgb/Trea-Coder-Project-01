import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("邮箱格式不正确"),
  password: z.string().min(1, "请输入密码"),
});

export const patientSchema = z.object({
  name: z.string().min(1, "姓名不能为空"),
  idCard: z.string().regex(/^\d{17}[\dXx]$/, "身份证格式不正确"),
  gender: z.enum(["男", "女"]),
  age: z.number().int().min(0).max(150, "年龄不合法"),
  phone: z.string().regex(/^1[3-9]\d{9}$/, "手机号格式不正确").optional().or(z.literal("")),
  address: z.string().optional(),
});

export const referralSchema = z.object({
  patientId: z.string().min(1, "请选择患者"),
  targetDepartmentId: z.string().min(1, "请选择目标科室"),
  chiefComplaint: z.string().min(1, "主诉不能为空"),
  medicalHistory: z.string().min(1, "病史不能为空"),
  currentMedications: z.string().optional(),
  physicalExamination: z.string().optional(),
  diagnosis: z.string().optional(),
  urgencyLevel: z.enum(["LOW", "MEDIUM", "HIGH", "EMERGENCY"]),
  referralReason: z.string().min(1, "转诊理由不能为空"),
  notes: z.string().optional(),
});

export const scheduleSchema = z.object({
  departmentId: z.string().min(1, "请选择科室"),
  nurseId: z.string().optional(),
  date: z.string().min(1, "请选择日期"),
  startTime: z.string().min(1, "请选择开始时间"),
  endTime: z.string().min(1, "请选择结束时间"),
  maxPatients: z.number().int().min(1, "最大接诊人数至少为1"),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
});

export const referralActionSchema = z.object({
  reason: z.string().optional(),
  additionalInfo: z.string().optional(),
  scheduleId: z.string().optional(),
  appointmentTime: z.string().optional(),
});
