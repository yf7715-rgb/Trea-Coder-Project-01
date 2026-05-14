import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { DefectStatus, InspectionStatus, WorkOrderStatus, RiskLevel } from '@/types';

export async function GET() {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const [
      totalRoads,
      totalDefects,
      pendingDefects,
      inRepairDefects,
      completedDefects,
      totalWorkOrders,
      pendingWorkOrders,
      inProgressWorkOrders,
      completedWorkOrders,
      totalInspections,
      pendingInspections,
      completedInspections,
      defectsByRisk,
      defectsByType,
      defectsByMonth,
      totalUsers,
    ] = await Promise.all([
      prisma.road.count(),
      prisma.defect.count(),
      prisma.defect.count({ where: { status: { in: [DefectStatus.REPORTED, DefectStatus.CONFIRMED, DefectStatus.ASSIGNED] } } }),
      prisma.defect.count({ where: { status: DefectStatus.IN_REPAIR } }),
      prisma.defect.count({ where: { status: { in: [DefectStatus.ACCEPTED, DefectStatus.CLOSED] } } }),
      prisma.workOrder.count(),
      prisma.workOrder.count({ where: { status: { in: [WorkOrderStatus.PENDING, WorkOrderStatus.ASSIGNED] } } }),
      prisma.workOrder.count({ where: { status: WorkOrderStatus.IN_PROGRESS } }),
      prisma.workOrder.count({ where: { status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.ACCEPTED] } } }),
      prisma.inspection.count(),
      prisma.inspection.count({ where: { status: { in: [InspectionStatus.PENDING, InspectionStatus.IN_PROGRESS] } } }),
      prisma.inspection.count({ where: { status: InspectionStatus.COMPLETED } }),
      prisma.defect.groupBy({
        by: ['riskLevel'],
        _count: { riskLevel: true },
      }),
      prisma.defect.groupBy({
        by: ['defectType'],
        _count: { defectType: true },
      }),
      getDefectsByMonth(),
      prisma.user.count(),
    ]);

    const riskStats: Record<string, number> = {
      [RiskLevel.LOW]: 0,
      [RiskLevel.MEDIUM]: 0,
      [RiskLevel.HIGH]: 0,
      [RiskLevel.CRITICAL]: 0,
    };
    defectsByRisk.forEach((item) => {
      riskStats[item.riskLevel] = item._count.riskLevel;
    });

    const typeStats: Record<string, number> = {};
    defectsByType.forEach((item) => {
      typeStats[item.defectType] = item._count.defectType;
    });

    return jsonResponse({
      overview: {
        totalRoads,
        totalDefects,
        pendingDefects,
        inRepairDefects,
        completedDefects,
        totalWorkOrders,
        pendingWorkOrders,
        inProgressWorkOrders,
        completedWorkOrders,
        totalInspections,
        pendingInspections,
        completedInspections,
        totalUsers,
      },
      byRisk: riskStats,
      byType: typeStats,
      byMonth: defectsByMonth,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return errorResponse('获取统计数据失败', 500);
  }
}

async function getDefectsByMonth() {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  
  const defects = await prisma.defect.findMany({
    where: {
      reportedAt: { gte: sixMonthsAgo },
    },
    select: { reportedAt: true },
  });

  const monthMap: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthMap[key] = 0;
  }

  defects.forEach((d) => {
    const date = new Date(d.reportedAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (monthMap.hasOwnProperty(key)) {
      monthMap[key]++;
    }
  });

  return Object.entries(monthMap).map(([month, count]) => ({ month, count }));
}
