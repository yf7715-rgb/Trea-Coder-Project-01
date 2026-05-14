import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse, generateCode } from '@/lib/utils';
import { UserRole, DefectStatus, RiskLevel } from '@/types';

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status') || '';
    const riskLevel = searchParams.get('riskLevel') || '';
    const defectType = searchParams.get('defectType') || '';
    const roadId = searchParams.get('roadId') || '';
    const keyword = searchParams.get('keyword') || '';
    const mine = searchParams.get('mine') === 'true';

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (riskLevel) where.riskLevel = riskLevel;
    if (defectType) where.defectType = defectType;
    if (roadId) where.roadId = roadId;
    if (mine && auth.user) where.reporterId = auth.user.userId;

    if (keyword) {
      where.OR = [
        { defectCode: { contains: keyword } },
        { locationDetail: { contains: keyword } },
        { description: { contains: keyword } },
        {
          road: {
            is: {
              OR: [
                { roadCode: { contains: keyword } },
                { roadName: { contains: keyword } },
                { district: { contains: keyword } },
              ],
            },
          },
        },
        {
          reporter: {
            is: {
              name: { contains: keyword },
            },
          },
        },
      ];
    }

    const [total, defects] = await prisma.$transaction([
      prisma.defect.count({ where }),
      prisma.defect.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          road: { select: { roadCode: true, roadName: true, district: true } },
          reporter: { select: { id: true, name: true } },
          inspection: { select: { planName: true } },
          _count: { select: { workOrders: true, history: true } },
        },
      }),
    ]);

    return jsonResponse({
      list: defects,
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Get defects error:', error);
    return errorResponse('获取病害列表失败', 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { roadId, inspectionId, defectType, locationDetail, latitude, longitude, riskLevel, description, photos } = body;

    if (!roadId || !defectType || !locationDetail || !riskLevel || !description) {
      return errorResponse('请填写必要字段');
    }

    const defect = await prisma.defect.create({
      data: {
        defectCode: generateCode('DF'),
        roadId,
        inspectionId: inspectionId || null,
        reporterId: auth.user.userId,
        defectType,
        locationDetail,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        riskLevel: riskLevel as RiskLevel,
        description,
        photos: photos || null,
        status: DefectStatus.REPORTED,
      },
    });

    await prisma.defectHistory.create({
      data: {
        defectId: defect.id,
        action: '上报病害',
        actorName: auth.user.name,
        actorRole: auth.user.role,
        toStatus: DefectStatus.REPORTED,
      },
    });

    return jsonResponse(defect, 201);
  } catch (error) {
    console.error('Create defect error:', error);
    return errorResponse('上报病害失败', 500);
  }
}
