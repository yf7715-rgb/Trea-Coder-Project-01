import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, generateReferralNumber } from "@/lib/utils";
import { referralSchema } from "@/lib/validation";
import { ReferralStatus } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status") as ReferralStatus | null;
    const urgency = searchParams.get("urgency");
    const search = searchParams.get("search");
    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const userSpecialty = (session.user as any).specialty;

    let where: any = {};

    if (status) {
      where.status = status;
    }

    if (urgency) {
      where.urgencyLevel = urgency;
    }

    if (search) {
      where.OR = [
        { referralNumber: { contains: search } },
        { patient: { name: { contains: search } } },
        { chiefComplaint: { contains: search } },
      ];
    }

    if (userRole === "GENERAL_PRACTITIONER") {
      where.createdBy = userId;
    } else if (userRole === "SPECIALIST_NURSE") {
      where.targetDepartment = {
        specialty: userSpecialty,
      };
    }

    const referrals = await prisma.referral.findMany({
      where,
      include: {
        patient: true,
        creator: {
          select: { id: true, name: true, email: true },
        },
        handler: {
          select: { id: true, name: true, email: true },
        },
        targetDepartment: true,
        schedule: true,
        statusLogs: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: [
        { urgencyLevel: "desc" },
        { createdAt: "desc" },
      ],
    });

    return successResponse(referrals);
  } catch (error) {
    console.error("获取转诊列表失败:", error);
    return errorResponse("获取转诊列表失败", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const userRole = (session.user as any).role;
    if (userRole !== "GENERAL_PRACTITIONER" && userRole !== "ADMIN") {
      return errorResponse("没有权限创建转诊申请", 403);
    }

    const body = await request.json();
    const validated = referralSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse(validated.error.issues[0].message);
    }

    const referralNumber = generateReferralNumber();

    const referral = await prisma.referral.create({
      data: {
        ...validated.data,
        referralNumber,
        createdBy: (session.user as any).id,
        status: "SUBMITTED" as ReferralStatus,
      },
      include: {
        patient: true,
        creator: { select: { id: true, name: true } },
        targetDepartment: true,
      },
    });

    await prisma.referralStatusLog.create({
      data: {
        referralId: referral.id,
        userId: (session.user as any).id,
        toStatus: "SUBMITTED",
        reason: "提交转诊申请",
      },
    });

    return successResponse(referral);
  } catch (error) {
    console.error("创建转诊申请失败:", error);
    return errorResponse("创建转诊申请失败", 500);
  }
}
