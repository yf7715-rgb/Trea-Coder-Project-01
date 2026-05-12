import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";
import { scheduleSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const searchParams = request.nextUrl.searchParams;
    const departmentId = searchParams.get("departmentId");
    const date = searchParams.get("date");
    const includeInactive = searchParams.get("includeInactive") === "true";
    const userSpecialty = (session.user as any).specialty;
    const userRole = (session.user as any).role;

    let where: any = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      where.date = {
        gte: startDate,
        lte: endDate,
      };
    }

    if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
      where.department = {
        specialty: userSpecialty,
      };
    }

    const schedules = await prisma.schedule.findMany({
      where,
      include: {
        department: true,
        nurse: { select: { id: true, name: true } },
        referrals: {
          include: {
            patient: true,
          },
        },
      },
      orderBy: [
        { date: "asc" },
        { startTime: "asc" },
      ],
    });

    return successResponse(schedules);
  } catch (error) {
    console.error("获取排班列表失败:", error);
    return errorResponse("获取排班列表失败", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const userRole = (session.user as any).role;
    if (userRole !== "ADMIN" && userRole !== "SPECIALIST_NURSE") {
      return errorResponse("没有权限创建排班", 403);
    }

    const body = await request.json();
    const validated = scheduleSchema.safeParse({
      ...body,
      maxPatients: Number(body.maxPatients),
    });

    if (!validated.success) {
      return errorResponse(validated.error.issues[0].message);
    }

    const schedule = await prisma.schedule.create({
      data: {
        ...validated.data,
        date: new Date(validated.data.date),
      },
      include: {
        department: true,
        nurse: { select: { id: true, name: true } },
      },
    });

    return successResponse(schedule);
  } catch (error) {
    console.error("创建排班失败:", error);
    return errorResponse("创建排班失败", 500);
  }
}
