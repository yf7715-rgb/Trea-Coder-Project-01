import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole, InspectionStatus } from '@/types';

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status') || '';
    const roadId = searchParams.get('roadId') || '';
    const inspectorId = searchParams.get('inspectorId') || '';
    const mine = searchParams.get('mine') === 'true';

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (roadId) where.roadId = roadId;
    if (inspectorId) where.inspectorId = inspectorId;
    if (mine && auth.user) where.inspectorId = auth.user.userId;

    const [total, inspections] = await prisma.$transaction([
      prisma.inspection.count({ where }),
      prisma.inspection.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { planDate: 'desc' },
        include: {
          road: { select: { roadCode: true, roadName: true } },
          inspector: { select: { id: true, name: true } },
          _count: { select: { defects: true } },
        },
      }),
    ]);

    return jsonResponse({
      list: inspections,
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Get inspections error:', error);
    return errorResponse('获取巡检计划列表失败', 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth([UserRole.DISPATCHER, UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { planName, roadId, inspectorId, planDate, notes } = body;

    if (!planName || !roadId || !inspectorId || !planDate) {
      return errorResponse('请填写必要字段');
    }

    const inspection = await prisma.inspection.create({
      data: {
        planName,
        roadId,
        inspectorId,
        planDate: new Date(planDate),
        notes,
      },
    });

    return jsonResponse(inspection, 201);
  } catch (error) {
    console.error('Create inspection error:', error);
    return errorResponse('创建巡检计划失败', 500);
  }
}
