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
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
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

    if (startDateParam && endDateParam) {
      const start = new Date(startDateParam);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDateParam);
      end.setHours(23, 59, 59, 999);
      where.date = {
        gte: start,
        lte: end,
      };
    } else if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      where.date = {
        gte: start,
        lte: end,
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
    const userSpecialty = (session.user as any).specialty;
    const userId = (session.user as any).id;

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

    if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
      const targetDept = await prisma.department.findUnique({
        where: { id: validated.data.departmentId },
      });

      if (!targetDept) {
        return errorResponse("科室不存在", 404);
      }

      if (targetDept.specialty !== userSpecialty) {
        return errorResponse("只能为自己的专科创建排班", 403);
      }
    }

    const createData: any = {
      ...validated.data,
      date: new Date(validated.data.date),
    };

    if (userRole === "SPECIALIST_NURSE") {
      createData.nurseId = userId;
    }

    const schedule = await prisma.schedule.create({
      data: createData,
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
