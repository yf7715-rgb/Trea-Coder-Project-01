import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";
import type { ReferralStatus, UrgencyLevel } from "@/types";

const REFERRAL_STATUSES: ReferralStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "PENDING_REVIEW",
  "NEEDS_MORE_INFO",
  "ACCEPTED",
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const URGENCY_LEVELS: UrgencyLevel[] = ["LOW", "MEDIUM", "HIGH", "EMERGENCY"];

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const userSpecialty = (session.user as any).specialty;

    let where: any = {};

    if (userRole === "GENERAL_PRACTITIONER") {
      where.createdBy = userId;
    } else if (userRole === "SPECIALIST_NURSE") {
      where.targetDepartment = {
        specialty: userSpecialty,
      };
    }

    const totalReferrals = await prisma.referral.count({ where });

    const statusCounts = await Promise.all(
      REFERRAL_STATUSES.map(async (status) => ({
        status,
        count: await prisma.referral.count({
          where: { ...where, status },
        }),
      }))
    );

    const urgencyCounts = await Promise.all(
      URGENCY_LEVELS.map(async (urgency) => ({
        urgency,
        count: await prisma.referral.count({
          where: { ...where, urgencyLevel: urgency },
        }),
      }))
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayReferrals = await prisma.referral.count({
      where: {
        ...where,
        createdAt: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    const pendingCount = await prisma.referral.count({
      where: {
        ...where,
        status: {
          in: [
            "SUBMITTED",
            "PENDING_REVIEW",
            "NEEDS_MORE_INFO",
          ],
        },
      },
    });

    const todaySchedules = await prisma.schedule.count({
      where: {
        date: {
          gte: today,
          lt: tomorrow,
        },
        isActive: true,
      },
    });

    return successResponse({
      totalReferrals,
      todayReferrals,
      pendingCount,
      todaySchedules,
      statusCounts: statusCounts.filter((s) => s.count > 0),
      urgencyCounts: urgencyCounts.filter((u) => u.count > 0),
    });
  } catch (error) {
    console.error("获取统计数据失败:", error);
    return errorResponse("获取统计数据失败", 500);
  }
}
