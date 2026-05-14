import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole, DefectStatus } from '@/types';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const defect = await prisma.defect.findUnique({
      where: { id: params.id },
      include: {
        road: true,
        reporter: { select: { id: true, name: true, phone: true } },
        inspection: { select: { planName: true, planDate: true } },
        workOrders: {
          orderBy: { createdAt: 'desc' },
          include: {
            assignedTo: { select: { name: true, phone: true } },
            createdBy: { select: { name: true } },
            acceptance: true,
            progress: { orderBy: { createdAt: 'desc' } },
          },
        },
        history: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!defect) {
      return errorResponse('病害不存在', 404);
    }

    return jsonResponse(defect);
  } catch (error) {
    console.error('Get defect error:', error);
    return errorResponse('获取病害详情失败', 500);
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const body = await request.json();
    const { action, remark, ...data } = body;

    const defect = await prisma.defect.findUnique({ where: { id: params.id } });
    if (!defect) return errorResponse('病害不存在', 404);

    const fromStatus = defect.status;
    let toStatus: DefectStatus | null = null;
    let actionText = '';

    if (action === 'confirm') {
      toStatus = DefectStatus.CONFIRMED;
      actionText = '确认病害';
    } else if (action === 'assign') {
      toStatus = DefectStatus.ASSIGNED;
      actionText = '派单中';
    } else if (action === 'start_repair') {
      toStatus = DefectStatus.IN_REPAIR;
      actionText = '开始维修';
    } else if (action === 'submit_acceptance') {
      toStatus = DefectStatus.AWAITING_ACCEPTANCE;
      actionText = '提交验收';
    } else if (action === 'accept') {
      toStatus = DefectStatus.ACCEPTED;
      actionText = '验收通过';
    } else if (action === 'reject') {
      toStatus = DefectStatus.REJECTED;
      actionText = '验收驳回';
    } else if (action === 'close') {
      toStatus = DefectStatus.CLOSED;
      actionText = '关闭';
    }

    const updateData: Record<string, unknown> = { ...data };
    if (toStatus) {
      updateData.status = toStatus;
      if (toStatus === DefectStatus.CONFIRMED) updateData.confirmedAt = new Date();
      if (toStatus === DefectStatus.CLOSED) updateData.closedAt = new Date();
    }

    const updatedDefect = await prisma.defect.update({
      where: { id: params.id },
      data: updateData,
    });

    if (actionText) {
      await prisma.defectHistory.create({
        data: {
          defectId: params.id,
          action: actionText,
          actorName: auth.user.name,
          actorRole: auth.user.role,
          fromStatus,
          toStatus: toStatus || undefined,
          remark,
        },
      });
    }

    return jsonResponse(updatedDefect);
  } catch (error) {
    console.error('Update defect error:', error);
    return errorResponse('更新病害状态失败', 500);
  }
}
