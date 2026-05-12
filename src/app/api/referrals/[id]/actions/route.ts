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

const isScheduleExpired = (scheduleDate: Date, endTime: string): boolean => {
  const [hours, minutes] = endTime.split(":").map(Number);
  const scheduleEndDateTime = new Date(scheduleDate);
  scheduleEndDateTime.setHours(hours, minutes, 0, 0);
  return Date.now() > scheduleEndDateTime.getTime();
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
        schedule: true,
        supplementalInfos: {
          include: {
            requestUser: { select: { id: true, name: true } },
            responseUser: { select: { id: true, name: true } },
          },
          orderBy: { requestedAt: "desc" },
        },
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
    };

    if (action !== "resubmit" && action !== "cancel") {
      updateData.handledBy = userId;
    } else if (referral.handledBy) {
      updateData.handledBy = referral.handledBy;
    }

    if (action === "reject" && reason) {
      updateData.rejectionReason = reason;
    }

    if (action === "requestInfo" && additionalInfo) {
      updateData.additionalInfoRequest = additionalInfo;
    }

    if (action === "resubmit") {
      updateData.additionalInfoRequest = null;
    }

    if (action === "cancel" && referral.status === "SCHEDULED") {
      updateData.scheduleId = null;
      updateData.appointmentTime = null;
    }

    const result = await prisma.$transaction(async (tx) => {
      if (action === "requestInfo" && additionalInfo) {
        await tx.referralSupplementalInfo.create({
          data: {
            referralId: params.id,
            requestUserId: userId,
            requestContent: additionalInfo,
          },
        });
      }

      if (action === "resubmit" && reason) {
        const pendingInfo = referral.supplementalInfos?.find(
          (info: any) => !info.respondedAt
        );
        if (pendingInfo) {
          await tx.referralSupplementalInfo.update({
            where: { id: pendingInfo.id },
            data: {
              responseUserId: userId,
              responseContent: reason,
              respondedAt: new Date(),
            },
          });
        }
      }

      if (action === "cancel" && referral.status === "SCHEDULED" && referral.scheduleId) {
        const schedule = await tx.schedule.findUnique({
          where: { id: referral.scheduleId },
        });

        if (schedule && schedule.currentPatients > 0) {
          await tx.schedule.update({
            where: { id: referral.scheduleId },
            data: { currentPatients: { decrement: 1 } },
          });
        }
      }

      if (action === "schedule") {
        const schedule = await tx.schedule.findUnique({
          where: { id: scheduleId },
          include: { department: true },
        });

        if (!schedule) {
          throw new Error("404:排班不存在");
        }

        if (!schedule.isActive) {
          throw new Error("400:该排班已停用");
        }

        if (isScheduleExpired(schedule.date, schedule.endTime)) {
          throw new Error("400:该排班已过期");
        }

        if (schedule.currentPatients >= schedule.maxPatients) {
          throw new Error("400:该排班已约满");
        }

        if (schedule.departmentId !== referral.targetDepartmentId) {
          throw new Error("400:排班不属于目标科室");
        }

        if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
          if (schedule.department.specialty !== userSpecialty) {
            throw new Error("403:只能选择本专科的排班");
          }
        }

        const updatedSchedule = await tx.schedule.update({
          where: { id: scheduleId },
          data: { currentPatients: { increment: 1 } },
        });

        if (updatedSchedule.currentPatients > updatedSchedule.maxPatients) {
          throw new Error("400:该排班已约满");
        }

        updateData.scheduleId = scheduleId;
        if (appointmentTime) {
          updateData.appointmentTime = new Date(appointmentTime);
        }
      }

      const updatedReferral = await tx.referral.update({
        where: { id: params.id },
        data: updateData,
        include: {
          patient: true,
          creator: { select: { id: true, name: true } },
          handler: { select: { id: true, name: true } },
          targetDepartment: true,
          schedule: true,
          statusLogs: {
            include: { user: { select: { id: true, name: true } } },
            orderBy: { createdAt: "desc" },
          },
          supplementalInfos: {
            include: {
              requestUser: { select: { id: true, name: true } },
              responseUser: { select: { id: true, name: true } },
            },
            orderBy: { requestedAt: "desc" },
          },
        },
      });

      await tx.referralStatusLog.create({
        data: {
          referralId: params.id,
          userId,
          fromStatus: referral.status,
          toStatus: targetStatus,
          reason: reason || additionalInfo || undefined,
        },
      });

      return updatedReferral;
    });

    return successResponse(result);
  } catch (error: any) {
    console.error("操作失败:", error);
    if (error?.message) {
      const match = error.message.match(/^(\d{3}):(.+)$/);
      if (match) {
        const status = parseInt(match[1]);
        return errorResponse(match[2].trim(), status);
      }
    }
    return errorResponse("操作失败", 500);
  }
}
