import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";
import type { ReferralStatus } from "@/types";

const ACTION_MAP: Record<string, ReferralStatus> = {
  accept: "ACCEPTED",
  reject: "REJECTED",
  requestInfo: "NEEDS_MORE_INFO",
  resubmit: "SUBMITTED",
  schedule: "SCHEDULED",
  startTreatment: "IN_PROGRESS",
  complete: "COMPLETED",
  cancel: "CANCELLED",
};

const ACTION_PERMISSIONS: Record<string, string[]> = {
  accept: ["SPECIALIST_NURSE", "ADMIN"],
  reject: ["SPECIALIST_NURSE", "ADMIN"],
  requestInfo: ["SPECIALIST_NURSE", "ADMIN"],
  resubmit: ["GENERAL_PRACTITIONER", "ADMIN"],
  schedule: ["SPECIALIST_NURSE", "ADMIN"],
  startTreatment: ["SPECIALIST_NURSE", "ADMIN"],
  complete: ["SPECIALIST_NURSE", "ADMIN"],
  cancel: ["GENERAL_PRACTITIONER", "ADMIN"],
};

const ALLOWED_TRANSITIONS: Partial<Record<ReferralStatus, ReferralStatus[]>> = {
  SUBMITTED: [
    "PENDING_REVIEW",
    "NEEDS_MORE_INFO",
    "ACCEPTED",
    "REJECTED",
  ],
  PENDING_REVIEW: [
    "NEEDS_MORE_INFO",
    "ACCEPTED",
    "REJECTED",
  ],
  NEEDS_MORE_INFO: [
    "SUBMITTED",
    "CANCELLED",
  ],
  ACCEPTED: [
    "SCHEDULED",
    "IN_PROGRESS",
    "REJECTED",
  ],
  SCHEDULED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  DRAFT: ["SUBMITTED", "CANCELLED"],
};

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const body = await request.json();
    const { action, reason, additionalInfo, scheduleId, appointmentTime } = body;

    if (!action || !ACTION_MAP[action]) {
      return errorResponse("无效的操作", 400);
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const userSpecialty = (session.user as any).specialty;

    if (!ACTION_PERMISSIONS[action].includes(userRole)) {
      return errorResponse("没有权限执行此操作", 403);
    }

    let where: any = { id: params.id };

    if (userRole === "GENERAL_PRACTITIONER") {
      where.createdBy = userId;
    } else if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
      where.targetDepartment = {
        specialty: userSpecialty,
      };
    }

    const referral = await prisma.referral.findFirst({
      where,
      include: {
        targetDepartment: true,
      },
    });

    if (!referral) {
      return errorResponse("转诊记录不存在或无权限操作", 404);
    }

    const targetStatus = ACTION_MAP[action];
    const allowedTransitions = ALLOWED_TRANSITIONS[referral.status as ReferralStatus] || [];

    if (!allowedTransitions.includes(targetStatus) && referral.status !== targetStatus) {
      return errorResponse(`无法从 ${referral.status} 转换到 ${targetStatus}`, 400);
    }

    if (action === "schedule" && !scheduleId) {
      return errorResponse("请选择排班");
    }

    if (action === "resubmit" && !reason) {
      return errorResponse("请填写补充材料");
    }

    const updateData: any = {
      status: targetStatus,
      handledBy: userId,
    };

    if (action === "reject" && reason) {
      updateData.rejectionReason = reason;
    }

    if (action === "requestInfo" && additionalInfo) {
      updateData.additionalInfoRequest = additionalInfo;
    }

    if (action === "resubmit") {
      updateData.additionalInfoRequest = null;
    }

    if (action === "schedule") {
      const schedule = await prisma.schedule.findUnique({
        where: { id: scheduleId },
        include: { department: true },
      });

      if (!schedule) {
        return errorResponse("排班不存在", 404);
      }

      if (!schedule.isActive) {
        return errorResponse("该排班已停用", 400);
      }

      if (schedule.currentPatients >= schedule.maxPatients) {
        return errorResponse("该排班已约满", 400);
      }

      if (schedule.departmentId !== referral.targetDepartmentId) {
        return errorResponse("排班不属于目标科室", 400);
      }

      if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
        if (schedule.department.specialty !== userSpecialty) {
          return errorResponse("只能选择本专科的排班", 403);
        }
      }

      updateData.scheduleId = scheduleId;
      if (appointmentTime) {
        updateData.appointmentTime = new Date(appointmentTime);
      }

      await prisma.schedule.update({
        where: { id: scheduleId },
        data: { currentPatients: { increment: 1 } },
      });
    }

    const updatedReferral = await prisma.referral.update({
      where: { id: params.id },
      data: updateData,
      include: {
        patient: true,
        creator: { select: { id: true, name: true } },
        targetDepartment: true,
        schedule: true,
        statusLogs: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    await prisma.referralStatusLog.create({
      data: {
        referralId: params.id,
        userId,
        fromStatus: referral.status,
        toStatus: targetStatus,
        reason: reason || additionalInfo || undefined,
      },
    });

    return successResponse(updatedReferral);
  } catch (error) {
    console.error("操作失败:", error);
    return errorResponse("操作失败", 500);
  }
}
