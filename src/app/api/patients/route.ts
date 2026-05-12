import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";
import { patientSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search");

    const patients = await prisma.patient.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search } },
              { idCard: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return successResponse(patients);
  } catch (error) {
    console.error("获取患者列表失败:", error);
    return errorResponse("获取患者列表失败", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return errorResponse("未登录", 401);
    }

    const body = await request.json();
    const validated = patientSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse(validated.error.issues[0].message);
    }

    const existingPatient = await prisma.patient.findUnique({
      where: { idCard: validated.data.idCard },
    });

    if (existingPatient) {
      return errorResponse("该患者已存在");
    }

    const patient = await prisma.patient.create({
      data: validated.data,
    });

    return successResponse(patient);
  } catch (error: any) {
    console.error("创建患者失败:", error);
    if (error?.code === "P2002") {
      return errorResponse("身份证号已存在");
    }
    return errorResponse("创建患者失败", 500);
  }
}
