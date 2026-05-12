import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppLayout } from "@/components/AppLayout";
import { StatsCard } from "@/components/StatsCard";
import {
  Activity,
  Clock,
  AlertTriangle,
  Calendar,
  FileText,
} from "lucide-react";
import {
  REFERRAL_STATUS_LABELS,
  URGENCY_LEVEL_LABELS,
  REFERRAL_STATUS_COLORS,
  URGENCY_LEVEL_COLORS,
} from "@/types";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const userRole = (session.user as any).role;
  const userId = (session.user as any).id;
  const userSpecialty = (session.user as any).specialty;

  let where: any = {};

  if (userRole === "GENERAL_PRACTITIONER") {
    where.createdBy = userId;
  } else if (userRole === "SPECIALIST_NURSE") {
    where.targetDepartment = {
      specialty: userSpecialty,
    };
  }

  const totalReferrals = await prisma.referral.count({ where });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayReferrals = await prisma.referral.count({
    where: {
      ...where,
      createdAt: {
        gte: today,
        lt: tomorrow,
      },
    },
  });

  const pendingCount = await prisma.referral.count({
    where: {
      ...where,
      status: {
        in: ["SUBMITTED", "PENDING_REVIEW", "NEEDS_MORE_INFO"],
      },
    },
  });

  const todaySchedules = await prisma.schedule.count({
    where: {
      date: {
        gte: today,
        lt: tomorrow,
      },
      isActive: true,
    },
  });

  const recentReferrals = await prisma.referral.findMany({
    where,
    include: {
      patient: true,
      targetDepartment: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">工作台</h1>
            <p className="text-gray-500 mt-1">欢迎回来，{session.user?.name}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="总转诊数"
            value={totalReferrals}
            icon={<FileText className="w-6 h-6" />}
            color="blue"
          />
          <StatsCard
            title="今日新增"
            value={todayReferrals}
            icon={<Activity className="w-6 h-6" />}
            color="green"
          />
          <StatsCard
            title="待处理"
            value={pendingCount}
            icon={<AlertTriangle className="w-6 h-6" />}
            color="orange"
          />
          <StatsCard
            title="今日排班"
            value={todaySchedules}
            icon={<Calendar className="w-6 h-6" />}
            color="indigo"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">最近转诊</h2>
              <Link
                href="/referrals"
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                查看全部
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentReferrals.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无转诊记录</p>
                </div>
              ) : (
                recentReferrals.map((referral) => (
                  <Link
                    key={referral.id}
                    href={`/referrals/${referral.id}`}
                    className="px-6 py-4 hover:bg-gray-50 transition-colors block"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-gray-900">
                            {referral.patient.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${URGENCY_LEVEL_COLORS[referral.urgencyLevel as keyof typeof URGENCY_LEVEL_COLORS]}`}
                          >
                            {URGENCY_LEVEL_LABELS[referral.urgencyLevel as keyof typeof URGENCY_LEVEL_LABELS]}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${REFERRAL_STATUS_COLORS[referral.status as keyof typeof REFERRAL_STATUS_COLORS]}`}
                          >
                            {REFERRAL_STATUS_LABELS[referral.status as keyof typeof REFERRAL_STATUS_LABELS]}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1 truncate">
                          {referral.chiefComplaint}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {referral.targetDepartment?.name} ·{" "}
                          {formatDateTime(referral.createdAt)}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">快捷操作</h2>
            </div>
            <div className="p-4 space-y-3">
              {(userRole === "GENERAL_PRACTITIONER" ||
                userRole === "ADMIN") && (
                <Link
                  href="/referrals/new"
                  className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
                >
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">新建转诊</p>
                    <p className="text-xs text-gray-500">提交新的转诊申请</p>
                  </div>
                </Link>
              )}

              <Link
                href="/referrals"
                className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="w-10 h-10 bg-gray-600 rounded-lg flex items-center justify-center">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">转诊列表</p>
                  <p className="text-xs text-gray-500">查看所有转诊记录</p>
                </div>
              </Link>

              {(userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") && (
                <Link
                  href="/schedules"
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">排班管理</p>
                    <p className="text-xs text-gray-500">查看和管理排班</p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
