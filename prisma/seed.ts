import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('开始生成种子数据...');

  const hashedPassword = await bcrypt.hash('123456', 10);
  const now = new Date();

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      password: hashedPassword,
      name: '系统管理员',
      role: 'ADMIN',
      phone: '13800000001',
    },
  });
  const dispatcher = await prisma.user.create({
    data: {
      username: 'dispatcher',
      password: hashedPassword,
      name: '张调度',
      role: 'DISPATCHER',
      phone: '13800000002',
    },
  });
  const inspector1 = await prisma.user.create({
    data: {
      username: 'inspector1',
      password: hashedPassword,
      name: '李巡检',
      role: 'INSPECTOR',
      phone: '13800000003',
    },
  });
  const inspector2 = await prisma.user.create({
    data: {
      username: 'inspector2',
      password: hashedPassword,
      name: '王巡检',
      role: 'INSPECTOR',
      phone: '13800000004',
    },
  });
  const inspector3 = await prisma.user.create({
    data: {
      username: 'inspector3',
      password: hashedPassword,
      name: '赵巡检',
      role: 'INSPECTOR',
      phone: '13800000005',
    },
  });
  const maintenance1 = await prisma.user.create({
    data: {
      username: 'maintenance1',
      password: hashedPassword,
      name: '养护一队',
      role: 'MAINTENANCE_TEAM',
      phone: '13800000006',
    },
  });
  const maintenance2 = await prisma.user.create({
    data: {
      username: 'maintenance2',
      password: hashedPassword,
      name: '养护二队',
      role: 'MAINTENANCE_TEAM',
      phone: '13800000007',
    },
  });

  console.log('用户创建完成');

  const roads = await Promise.all([
    prisma.road.create({
      data: {
        roadCode: 'RD202401001',
        roadName: '人民大道',
        roadType: '主干道',
        startPoint: '人民广场',
        endPoint: '火车站',
        length: 5.2,
        width: 24,
        lanes: 6,
        district: '市中心区',
        lastMaintenance: new Date('2024-03-15'),
      },
    }),
    prisma.road.create({
      data: {
        roadCode: 'RD202401002',
        roadName: '中山路',
        roadType: '主干道',
        startPoint: '中山路东口',
        endPoint: '中山路西口',
        length: 3.8,
        width: 22,
        lanes: 6,
        district: '市中心区',
        lastMaintenance: new Date('2024-02-20'),
      },
    }),
    prisma.road.create({
      data: {
        roadCode: 'RD202401003',
        roadName: '建设路',
        roadType: '次干道',
        startPoint: '建设一路口',
        endPoint: '建设五路口',
        length: 2.5,
        width: 16,
        lanes: 4,
        district: '东区',
      },
    }),
    prisma.road.create({
      data: {
        roadCode: 'RD202401004',
        roadName: '文化路',
        roadType: '次干道',
        startPoint: '文化公园',
        endPoint: '大学城',
        length: 4.1,
        width: 18,
        lanes: 4,
        district: '北区',
      },
    }),
    prisma.road.create({
      data: {
        roadCode: 'RD202401005',
        roadName: '和平路',
        roadType: '支路',
        startPoint: '和平小区',
        endPoint: '农贸市场',
        length: 1.2,
        width: 8,
        lanes: 2,
        district: '西区',
      },
    }),
    prisma.road.create({
      data: {
        roadCode: 'RD202401006',
        roadName: '解放大街',
        roadType: '主干道',
        startPoint: '解放桥',
        endPoint: '解放广场',
        length: 3.0,
        width: 26,
        lanes: 8,
        district: '南区',
      },
    }),
  ]);

  console.log('道路创建完成');

  const road1 = roads[0];
  const road2 = roads[1];
  const road3 = roads[2];

  const inspection1 = await prisma.inspection.create({
    data: {
      planName: '人民大道第1周巡检',
      roadId: road1.id,
      inspectorId: inspector1.id,
      planDate: now,
      status: 'IN_PROGRESS',
      actualStart: new Date(now.getTime() - 2 * 60 * 60 * 1000),
    },
  });

  const inspection2 = await prisma.inspection.create({
    data: {
      planName: '中山路第2周巡检',
      roadId: road2.id,
      inspectorId: inspector2.id,
      planDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      status: 'COMPLETED',
      actualStart: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
      actualEnd: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      weather: '晴天',
      notes: '发现3处病害已上报',
    },
  });

  const inspection3 = await prisma.inspection.create({
    data: {
      planName: '建设路第3周巡检',
      roadId: road3.id,
      inspectorId: inspector3.id,
      planDate: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
      status: 'COMPLETED',
      actualStart: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
      actualEnd: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
      weather: '多云',
      notes: '道路状况良好',
    },
  });

  console.log('巡检计划创建完成');

  const defect1 = await prisma.defect.create({
    data: {
      defectCode: 'DF2024010001',
      roadId: road1.id,
      inspectionId: inspection1.id,
      reporterId: inspector1.id,
      defectType: 'POTHOLE',
      locationDetail: '东侧K1+200处',
      riskLevel: 'HIGH',
      description: '路面坑槽约1.5m²，深度5cm，影响车辆通行',
      status: 'IN_REPAIR',
      reportedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      confirmedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
    },
  });

  const defect2 = await prisma.defect.create({
    data: {
      defectCode: 'DF2024010002',
      roadId: road1.id,
      inspectionId: inspection1.id,
      reporterId: inspector1.id,
      defectType: 'MANHOLE',
      locationDetail: '交叉口东南角',
      riskLevel: 'CRITICAL',
      description: '井盖下沉约10cm，有异响，存在安全隐患',
      status: 'AWAITING_ACCEPTANCE',
      reportedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      confirmedAt: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000),
    },
  });

  const defect3 = await prisma.defect.create({
    data: {
      defectCode: 'DF2024010003',
      roadId: road2.id,
      inspectionId: inspection2.id,
      reporterId: inspector2.id,
      defectType: 'CRACK',
      locationDetail: '西侧K2+500处',
      riskLevel: 'MEDIUM',
      description: '横向裂缝长约3m，宽度2mm',
      status: 'ACCEPTED',
      reportedAt: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
      confirmedAt: new Date(now.getTime() - 19 * 24 * 60 * 60 * 1000),
      closedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    },
  });

  const defect4 = await prisma.defect.create({
    data: {
      defectCode: 'DF2024010004',
      roadId: road2.id,
      reporterId: inspector2.id,
      defectType: 'DRAINAGE',
      locationDetail: '北侧人行道旁',
      riskLevel: 'LOW',
      description: '排水口堵塞，雨天积水严重',
      status: 'REPORTED',
      reportedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
    },
  });

  const defect5 = await prisma.defect.create({
    data: {
      defectCode: 'DF2024010005',
      roadId: road3.id,
      inspectionId: inspection3.id,
      reporterId: inspector3.id,
      defectType: 'SINKAGE',
      locationDetail: '下坡路段',
      riskLevel: 'HIGH',
      description: '路面沉降约15cm，面积约3m²',
      status: 'CLOSED',
      reportedAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      confirmedAt: new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000),
      closedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
    },
  });

  console.log('病害创建完成');

  const workOrder1 = await prisma.workOrder.create({
    data: {
      orderCode: 'WO2024010001',
      defectId: defect1.id,
      assignedToId: maintenance1.id,
      createdById: dispatcher.id,
      priority: 'HIGH',
      description: '修复人民大道K1+200坑槽',
      roadClosureImpact: 'PARTIAL',
      status: 'IN_PROGRESS',
      assignedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      startedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
    },
  });

  const workOrder2 = await prisma.workOrder.create({
    data: {
      orderCode: 'WO2024010002',
      defectId: defect2.id,
      assignedToId: maintenance2.id,
      createdById: dispatcher.id,
      priority: 'CRITICAL',
      description: '修复人民大道井盖下沉',
      roadClosureImpact: 'FULL',
      status: 'COMPLETED',
      assignedAt: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
      startedAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      completedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
    },
  });

  const workOrder3 = await prisma.workOrder.create({
    data: {
      orderCode: 'WO2024010003',
      defectId: defect3.id,
      assignedToId: maintenance1.id,
      createdById: dispatcher.id,
      priority: 'MEDIUM',
      description: '修复中山路裂缝',
      roadClosureImpact: 'NONE',
      status: 'ACCEPTED',
      assignedAt: new Date(now.getTime() - 18 * 24 * 60 * 60 * 1000),
      startedAt: new Date(now.getTime() - 17 * 24 * 60 * 60 * 1000),
      completedAt: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000),
    },
  });

  const workOrder4 = await prisma.workOrder.create({
    data: {
      orderCode: 'WO2024010004',
      defectId: defect5.id,
      assignedToId: maintenance2.id,
      createdById: dispatcher.id,
      priority: 'HIGH',
      description: '修复建设路沉降',
      roadClosureImpact: 'PARTIAL',
      status: 'ACCEPTED',
      assignedAt: new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000),
      startedAt: new Date(now.getTime() - 27 * 24 * 60 * 60 * 1000),
      completedAt: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
    },
  });

  console.log('工单创建完成');

  await Promise.all([
    prisma.defectHistory.create({
      data: { defectId: defect1.id, action: '上报病害', actorName: inspector1.name, actorRole: 'INSPECTOR', toStatus: 'REPORTED', createdAt: defect1.reportedAt },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect1.id, action: '确认病害', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'REPORTED', toStatus: 'CONFIRMED', createdAt: defect1.confirmedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect1.id, action: '派单中', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'CONFIRMED', toStatus: 'ASSIGNED', remark: '派给养护一队', createdAt: workOrder1.assignedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect1.id, action: '开始维修', actorName: maintenance1.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'ASSIGNED', toStatus: 'IN_REPAIR', createdAt: workOrder1.startedAt! },
    }),
  ]);

  await Promise.all([
    prisma.defectHistory.create({
      data: { defectId: defect2.id, action: '上报病害', actorName: inspector1.name, actorRole: 'INSPECTOR', toStatus: 'REPORTED', createdAt: defect2.reportedAt },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect2.id, action: '确认病害', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'REPORTED', toStatus: 'CONFIRMED', createdAt: defect2.confirmedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect2.id, action: '派单中', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'CONFIRMED', toStatus: 'ASSIGNED', remark: '派给养护二队', createdAt: workOrder2.assignedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect2.id, action: '开始维修', actorName: maintenance2.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'ASSIGNED', toStatus: 'IN_REPAIR', createdAt: workOrder2.startedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect2.id, action: '提交验收', actorName: maintenance2.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'IN_REPAIR', toStatus: 'AWAITING_ACCEPTANCE', createdAt: workOrder2.completedAt! },
    }),
  ]);

  await Promise.all([
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '上报病害', actorName: inspector2.name, actorRole: 'INSPECTOR', toStatus: 'REPORTED', createdAt: defect3.reportedAt },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '确认病害', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'REPORTED', toStatus: 'CONFIRMED', createdAt: defect3.confirmedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '派单中', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'CONFIRMED', toStatus: 'ASSIGNED', createdAt: workOrder3.assignedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '开始维修', actorName: maintenance1.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'ASSIGNED', toStatus: 'IN_REPAIR', createdAt: workOrder3.startedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '提交验收', actorName: maintenance1.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'IN_REPAIR', toStatus: 'AWAITING_ACCEPTANCE', createdAt: workOrder3.completedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect3.id, action: '验收通过', actorName: inspector1.name, actorRole: 'INSPECTOR', fromStatus: 'AWAITING_ACCEPTANCE', toStatus: 'ACCEPTED', remark: '维修质量合格', createdAt: defect3.closedAt! },
    }),
  ]);

  await Promise.all([
    prisma.defectHistory.create({
      data: { defectId: defect4.id, action: '上报病害', actorName: inspector2.name, actorRole: 'INSPECTOR', toStatus: 'REPORTED', createdAt: defect4.reportedAt },
    }),
  ]);

  await Promise.all([
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '上报病害', actorName: inspector3.name, actorRole: 'INSPECTOR', toStatus: 'REPORTED', createdAt: defect5.reportedAt },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '确认病害', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'REPORTED', toStatus: 'CONFIRMED', createdAt: defect5.confirmedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '派单中', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'CONFIRMED', toStatus: 'ASSIGNED', createdAt: workOrder4.assignedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '开始维修', actorName: maintenance2.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'ASSIGNED', toStatus: 'IN_REPAIR', createdAt: workOrder4.startedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '提交验收', actorName: maintenance2.name, actorRole: 'MAINTENANCE_TEAM', fromStatus: 'IN_REPAIR', toStatus: 'AWAITING_ACCEPTANCE', createdAt: workOrder4.completedAt! },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '验收通过', actorName: inspector3.name, actorRole: 'INSPECTOR', fromStatus: 'AWAITING_ACCEPTANCE', toStatus: 'ACCEPTED', createdAt: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000) },
    }),
    prisma.defectHistory.create({
      data: { defectId: defect5.id, action: '关闭', actorName: dispatcher.name, actorRole: 'DISPATCHER', fromStatus: 'ACCEPTED', toStatus: 'CLOSED', createdAt: defect5.closedAt! },
    }),
  ]);

  console.log('病害历史创建完成');

  await Promise.all([
    prisma.workProgress.create({
      data: { workOrderId: workOrder1.id, progress: 30, description: '已清理现场，开始切割破损路面', createdAt: new Date(workOrder1.startedAt!.getTime() + 4 * 60 * 60 * 1000) },
    }),
    prisma.workProgress.create({
      data: { workOrderId: workOrder1.id, progress: 70, description: '沥青铺设完成，等待冷却', createdAt: new Date(workOrder1.startedAt!.getTime() + 20 * 60 * 60 * 1000) },
    }),
  ]);

  await Promise.all([
    prisma.workProgress.create({
      data: { workOrderId: workOrder2.id, progress: 30, description: '已设置警示标志', createdAt: new Date(workOrder2.startedAt!.getTime() + 2 * 60 * 60 * 1000) },
    }),
    prisma.workProgress.create({
      data: { workOrderId: workOrder2.id, progress: 60, description: '取出旧井盖，浇筑新基座', createdAt: new Date(workOrder2.startedAt!.getTime() + 24 * 60 * 60 * 1000) },
    }),
    prisma.workProgress.create({
      data: { workOrderId: workOrder2.id, progress: 100, description: '安装新井盖，恢复通行', createdAt: new Date(workOrder2.completedAt!.getTime() - 1 * 60 * 60 * 1000) },
    }),
  ]);

  await Promise.all([
    prisma.workProgress.create({
      data: { workOrderId: workOrder3.id, progress: 50, description: '裂缝清理完成', createdAt: new Date(workOrder3.startedAt!.getTime() + 4 * 60 * 60 * 1000) },
    }),
    prisma.workProgress.create({
      data: { workOrderId: workOrder3.id, progress: 100, description: '灌缝处理完成', createdAt: workOrder3.completedAt! },
    }),
  ]);

  await Promise.all([
    prisma.workProgress.create({
      data: { workOrderId: workOrder4.id, progress: 40, description: '沉降区域开挖', createdAt: new Date(workOrder4.startedAt!.getTime() + 6 * 60 * 60 * 1000) },
    }),
    prisma.workProgress.create({
      data: { workOrderId: workOrder4.id, progress: 100, description: '路基加固，面层恢复', createdAt: workOrder4.completedAt! },
    }),
  ]);

  console.log('工单进度创建完成');

  await Promise.all([
    prisma.acceptance.create({
      data: {
        workOrderId: workOrder3.id,
        inspectorId: inspector1.id,
        result: 'PASS',
        remark: '维修质量符合标准，裂缝已完全处理',
        acceptedAt: new Date(workOrder3.completedAt!.getTime() + 24 * 60 * 60 * 1000),
      },
    }),
    prisma.acceptance.create({
      data: {
        workOrderId: workOrder4.id,
        inspectorId: inspector3.id,
        result: 'PASS',
        remark: '沉降修复完成，路面平整',
        acceptedAt: new Date(workOrder4.completedAt!.getTime() + 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  console.log('验收记录创建完成');

  console.log('\n==== 种子数据生成完成 ====');
  console.log('\n默认登录账号（密码均为 123456）：');
  console.log('  管理员: admin / 123456');
  console.log('  调度员: dispatcher / 123456');
  console.log('  巡检员: inspector1 / 123456');
  console.log('  养护队: maintenance1 / 123456');
  console.log('\n==========================');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
