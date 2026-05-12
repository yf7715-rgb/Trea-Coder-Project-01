import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const referral = await prisma.referral.findUnique({
      where: { id: params.id },
      include: {
        patient: true,
        creator: { select: { id: true, name: true, email: true } },
        handler: { select: { id: true, name: true, email: true } },
        targetDepartment: true,
        schedule: true,
        statusLogs: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        attachments: true,
      },
    });

    if (!referral) {
      return errorResponse("转诊记录不存在", 404);
    }

    return successResponse(referral);
  } catch (error) {
    console.error("获取转诊详情失败:", error);
    return errorResponse("获取转诊详情失败", 500);
  }
}
