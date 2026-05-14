import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse, generateCode } from '@/lib/utils';
import { UserRole } from '@/types';

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword') || '';
    const district = searchParams.get('district') || '';
    const roadType = searchParams.get('roadType') || '';

    const where: Record<string, unknown> = {};
    if (keyword) {
      where.OR = [
        { roadCode: { contains: keyword } },
        { roadName: { contains: keyword } },
      ];
    }
    if (district) where.district = district;
    if (roadType) where.roadType = roadType;

    const [total, roads] = await prisma.$transaction([
      prisma.road.count({ where }),
      prisma.road.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { inspections: true, defects: true },
          },
        },
      }),
    ]);

    return jsonResponse({
      list: roads,
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Get roads error:', error);
    return errorResponse('获取道路列表失败', 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth([UserRole.DISPATCHER, UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { roadName, roadType, startPoint, endPoint, length, width, lanes, district, notes } = body;

    if (!roadName || !roadType || !startPoint || !endPoint || !length || !district) {
      return errorResponse('请填写必要字段');
    }

    const road = await prisma.road.create({
      data: {
        roadCode: generateCode('RD'),
        roadName,
        roadType,
        startPoint,
        endPoint,
        length: parseFloat(length),
        width: width ? parseFloat(width) : null,
        lanes: lanes ? parseInt(lanes) : null,
        district,
        notes,
      },
    });

    return jsonResponse(road, 201);
  } catch (error) {
    console.error('Create road error:', error);
    return errorResponse('创建道路失败', 500);
  }
}
