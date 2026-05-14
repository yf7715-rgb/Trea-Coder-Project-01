import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole, InspectionStatus } from '@/types';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const inspection = await prisma.inspection.findUnique({
      where: { id: params.id },
      include: {
        road: true,
        inspector: { select: { id: true, name: true, phone: true } },
        defects: {
          orderBy: { createdAt: 'desc' },
          include: { reporter: { select: { name: true } } },
        },
      },
    });

    if (!inspection) {
      return errorResponse('巡检计划不存在', 404);
    }

    return jsonResponse(inspection);
  } catch (error) {
    console.error('Get inspection error:', error);
    return errorResponse('获取巡检计划详情失败', 500);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { action, ...data } = body;

    let updateData: Record<string, unknown> = { ...data };

    if (action === 'start') {
      updateData = {
        status: InspectionStatus.IN_PROGRESS,
        actualStart: new Date(),
      };
    } else if (action === 'complete') {
      updateData = {
        status: InspectionStatus.COMPLETED,
        actualEnd: new Date(),
        notes: data.notes,
        weather: data.weather,
      };
    } else if (action === 'cancel') {
      updateData = {
        status: InspectionStatus.CANCELLED,
        notes: data.notes,
      };
    }

    const inspection = await prisma.inspection.update({
      where: { id: params.id },
      data: updateData,
    });

    return jsonResponse(inspection);
  } catch (error) {
    console.error('Update inspection error:', error);
    return errorResponse('更新巡检计划失败', 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth([UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    await prisma.inspection.delete({ where: { id: params.id } });
    return jsonResponse({ message: '删除成功' });
  } catch (error) {
    console.error('Delete inspection error:', error);
    return errorResponse('删除失败', 500);
  }
}
