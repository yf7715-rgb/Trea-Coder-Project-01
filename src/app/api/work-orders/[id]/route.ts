import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole, WorkOrderStatus, DefectStatus } from '@/types';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const workOrder = await prisma.workOrder.findUnique({
      where: { id: params.id },
      include: {
        defect: {
          include: {
            road: true,
            reporter: { select: { name: true, phone: true } },
            history: { orderBy: { createdAt: 'desc' } },
          },
        },
        assignedTo: { select: { id: true, name: true, phone: true } },
        createdBy: { select: { name: true, phone: true } },
        acceptance: { include: { inspector: { select: { name: true } } } },
        progress: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!workOrder) {
      return errorResponse('工单不存在', 404);
    }

    return jsonResponse(workOrder);
  } catch (error) {
    console.error('Get work order error:', error);
    return errorResponse('获取工单详情失败', 500);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { action, progress, description, photos, result, remark, assignedToId, ...data } = body;

    const workOrder = await prisma.workOrder.findUnique({ where: { id: params.id }, include: { defect: true } });
    if (!workOrder) return errorResponse('工单不存在', 404);

    const defectId = workOrder.defect.id;
    const defectStatus = workOrder.defect.status;

    let newWorkOrderStatus = workOrder.status;
    let newDefectStatus = defectStatus;
    let updateData: Record<string, unknown> = { ...data };

    if (action === 'assign' && assignedToId) {
      newWorkOrderStatus = WorkOrderStatus.ASSIGNED;
      updateData = { assignedToId, status: newWorkOrderStatus, assignedAt: new Date() };
    } else if (action === 'start') {
      newWorkOrderStatus = WorkOrderStatus.IN_PROGRESS;
      newDefectStatus = DefectStatus.IN_REPAIR;
      updateData = { status: newWorkOrderStatus, startedAt: new Date() };
    } else if (action === 'progress') {
      await prisma.workProgress.create({
        data: {
          workOrderId: params.id,
          progress: parseInt(progress),
          description,
          photos: photos || null,
        },
      });
      return jsonResponse({ message: '进度已更新' });
    } else if (action === 'complete') {
      newWorkOrderStatus = WorkOrderStatus.COMPLETED;
      newDefectStatus = DefectStatus.AWAITING_ACCEPTANCE;
      updateData = { status: newWorkOrderStatus, completedAt: new Date() };
    } else if (action === 'accept') {
      newWorkOrderStatus = WorkOrderStatus.ACCEPTED;
      newDefectStatus = DefectStatus.ACCEPTED;
      updateData = { status: newWorkOrderStatus };

      await prisma.acceptance.create({
        data: {
          workOrderId: params.id,
          inspectorId: auth.user.userId,
          result: result || 'PASS',
          remark,
        },
      });
    } else if (action === 'reject') {
      newWorkOrderStatus = WorkOrderStatus.REJECTED;
      newDefectStatus = DefectStatus.REJECTED;
      updateData = { status: newWorkOrderStatus };

      await prisma.acceptance.create({
        data: {
          workOrderId: params.id,
          inspectorId: auth.user.userId,
          result: 'REJECT',
          remark,
        },
      });
    } else if (action === 'cancel') {
      newWorkOrderStatus = WorkOrderStatus.CANCELLED;
      updateData = { status: newWorkOrderStatus };
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.workOrder.update({
        where: { id: params.id },
        data: updateData,
      });

      if (newDefectStatus !== defectStatus) {
        await tx.defect.update({
          where: { id: defectId },
          data: { status: newDefectStatus },
        });

        await tx.defectHistory.create({
          data: {
            defectId,
            action: getActionText(action),
            actorName: auth.user.name,
            actorRole: auth.user.role,
            fromStatus: defectStatus,
            toStatus: newDefectStatus,
            remark,
          },
        });
      }

      return order;
    });

    return jsonResponse(updatedOrder);
  } catch (error) {
    console.error('Update work order error:', error);
    return errorResponse('更新工单失败', 500);
  }
}

function getActionText(action: string): string {
  const map: Record<string, string> = {
    assign: '分配工单',
    start: '开始维修',
    complete: '完成维修',
    accept: '验收通过',
    reject: '验收驳回',
    cancel: '取消工单',
  };
  return map[action] || '状态变更';
}
