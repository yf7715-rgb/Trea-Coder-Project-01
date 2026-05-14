import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse, generateCode } from '@/lib/utils';
import { UserRole, WorkOrderStatus, RiskLevel, RoadClosureImpact, DefectStatus } from '@/types';

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const status = searchParams.get('status') || '';
    const priority = searchParams.get('priority') || '';
    const defectId = searchParams.get('defectId') || '';
    const keyword = searchParams.get('keyword') || '';
    const mine = searchParams.get('mine') === 'true';

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (defectId) where.defectId = defectId;
    if (mine && auth.user) where.assignedToId = auth.user.userId;

    if (keyword) {
      where.OR = [
        { orderCode: { contains: keyword } },
        { description: { contains: keyword } },
        {
          defect: {
            is: {
              OR: [
                { defectCode: { contains: keyword } },
                { locationDetail: { contains: keyword } },
                { description: { contains: keyword } },
              ],
            },
          },
        },
        {
          assignedTo: {
            is: {
              name: { contains: keyword },
            },
          },
        },
      ];
    }

    const [total, workOrders] = await prisma.$transaction([
      prisma.workOrder.count({ where }),
      prisma.workOrder.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderCode: true,
          description: true,
          priority: true,
          status: true,
          roadClosureImpact: true,
          estimatedDuration: true,
          createdAt: true,
          assignedAt: true,
          startedAt: true,
          completedAt: true,
          defectId: true,
          defect: {
            select: {
              defectCode: true,
              defectType: true,
              riskLevel: true,
              locationDetail: true,
              road: { select: { roadName: true } },
            },
          },
          assignedTo: { select: { id: true, name: true, phone: true } },
          createdBy: { select: { name: true } },
          _count: { select: { progress: true } },
        },
      }),
    ]);

    return jsonResponse({
      list: workOrders,
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Get work orders error:', error);
    return errorResponse('获取工单列表失败', 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth([UserRole.DISPATCHER, UserRole.ADMIN]);
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const {
      defectId,
      assignedToId,
      priority,
      description,
      roadClosureImpact,
      closureStart,
      closureEnd,
      estimatedManHours,
      materials,
    } = body;

    if (!defectId || !priority || !description) {
      return errorResponse('请填写必要字段');
    }

    const defect = await prisma.defect.findUnique({ where: { id: defectId } });
    if (!defect) return errorResponse('关联病害不存在');

    const workOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.workOrder.create({
        data: {
          orderCode: generateCode('WO'),
          defectId,
          assignedToId: assignedToId || null,
          createdById: auth.user.userId,
          priority: priority as RiskLevel,
          description,
          roadClosureImpact: (roadClosureImpact as RoadClosureImpact) || RoadClosureImpact.NONE,
          closureStart: closureStart ? new Date(closureStart) : null,
          closureEnd: closureEnd ? new Date(closureEnd) : null,
          estimatedManHours: estimatedManHours ? parseInt(estimatedManHours) : null,
          materials: materials || null,
          status: assignedToId ? WorkOrderStatus.ASSIGNED : WorkOrderStatus.PENDING,
          assignedAt: assignedToId ? new Date() : null,
        },
      });

      await tx.defect.update({
        where: { id: defectId },
        data: { status: DefectStatus.ASSIGNED },
      });

      await tx.defectHistory.create({
        data: {
          defectId,
          action: '创建维修工单',
          actorName: auth.user.name,
          actorRole: auth.user.role,
          fromStatus: defect.status,
          toStatus: DefectStatus.ASSIGNED,
          remark: `工单号: ${order.orderCode}`,
        },
      });

      return order;
    });

    return jsonResponse(workOrder, 201);
  } catch (error) {
    console.error('Create work order error:', error);
    return errorResponse('创建工单失败', 500);
  }
}
