import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const departments = await prisma.department.findMany({
      orderBy: { name: "asc" },
    });

    return successResponse(departments);
  } catch (error) {
    console.error("获取科室列表失败:", error);
    return errorResponse("获取科室列表失败", 500);
  }
}
