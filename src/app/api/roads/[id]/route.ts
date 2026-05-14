import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole } from '@/types';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const road = await prisma.road.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { inspections: true, defects: true },
        },
        inspections: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { inspector: { select: { name: true } } },
        },
        defects: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { reporter: { select: { name: true } } },
        },
      },
    });

    if (!road) {
      return errorResponse('道路不存在', 404);
    }

    return jsonResponse(road);
  } catch (error) {
    console.error('Get road error:', error);
    return errorResponse('获取道路详情失败', 500);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth([UserRole.DISPATCHER, UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { roadName, roadType, startPoint, endPoint, length, width, lanes, district, notes } = body;

    const road = await prisma.road.update({
      where: { id: params.id },
      data: {
        roadName,
        roadType,
        startPoint,
        endPoint,
        length: length ? parseFloat(length) : undefined,
        width: width ? parseFloat(width) : null,
        lanes: lanes ? parseInt(lanes) : null,
        district,
        notes,
      },
    });

    return jsonResponse(road);
  } catch (error) {
    console.error('Update road error:', error);
    return errorResponse('更新道路失败', 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth([UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    await prisma.road.delete({ where: { id: params.id } });
    return jsonResponse({ message: '删除成功' });
  } catch (error) {
    console.error('Delete road error:', error);
    return errorResponse('删除失败，该道路可能有关联数据', 500);
  }
}
