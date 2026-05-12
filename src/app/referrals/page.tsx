"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/Button";
import { Loading, PageLoading } from "@/components/Loading";
import { EmptyState, SearchEmptyState, ErrorState } from "@/components/EmptyState";
import {
  REFERRAL_STATUS_LABELS,
  URGENCY_LEVEL_LABELS,
  REFERRAL_STATUS_COLORS,
  URGENCY_LEVEL_COLORS,
} from "@/types";
import { formatDateTime } from "@/lib/utils";
import {
  Plus,
  Search,
  Filter,
  ArrowRight,
  FileText,
  X,
} from "lucide-react";
import Link from "next/link";
import type { ReferralStatus, UrgencyLevel } from "@/types";

interface ReferralListItem {
  id: string;
  referralNumber: string;
  status: ReferralStatus;
  urgencyLevel: UrgencyLevel;
  chiefComplaint: string;
  createdAt: string;
  patient: { name: string };
  targetDepartment?: { name: string } | null;
  creator: { name: string };
}

export default function ReferralsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [referrals, setReferrals] = useState<ReferralListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get("status") || ""
  );
  const [urgencyFilter, setUrgencyFilter] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const userRole = (session?.user as any)?.role;

  const fetchReferrals = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter) params.set("status", statusFilter);
      if (urgencyFilter) params.set("urgency", urgencyFilter);

      const res = await fetch(`/api/referrals?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setReferrals(data.data);
      } else {
        setError(data.error || "加载失败");
      }
    } catch (err) {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      fetchReferrals();
    }
  }, [status, searchQuery, statusFilter, urgencyFilter]);

  if (status === "loading") {
    return <PageLoading />;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const hasActiveFilters = statusFilter || urgencyFilter;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">转诊管理</h1>
            <p className="text-gray-500 mt-1">查看和管理所有转诊申请</p>
          </div>
          {(userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN") && (
            <Link href="/referrals/new">
              <Button>
                <Plus className="w-4 h-4" />
                新建转诊
              </Button>
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-4 border-b border-gray-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索转诊单号、患者姓名、主诉..."
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <Button
                variant={showFilters ? "primary" : "secondary"}
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4" />
                筛选
                {hasActiveFilters && (
                  <span className="ml-1 bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                    {(statusFilter ? 1 : 0) + (urgencyFilter ? 1 : 0)}
                  </span>
                )}
              </Button>
            </div>

            {showFilters && (
              <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 whitespace-nowrap">
                    状态:
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">全部状态</option>
                    {Object.entries(REFERRAL_STATUS_LABELS).map(
                      ([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 whitespace-nowrap">
                    紧急程度:
                  </label>
                  <select
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">全部等级</option>
                    {Object.entries(URGENCY_LEVEL_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={() => {
                      setStatusFilter("");
                      setUrgencyFilter("");
                    }}
                    className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-4 h-4" />
                    清除筛选
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="py-12">
                <Loading size="lg" />
              </div>
            ) : error ? (
              <ErrorState message={error} />
            ) : referrals.length === 0 ? (
              searchQuery ? (
                <SearchEmptyState query={searchQuery} />
              ) : (
                <EmptyState
                  icon={<FileText className="w-8 h-8 text-gray-400" />}
                  title="暂无转诊记录"
                  description={
                    userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN"
                      ? "点击右上角按钮创建新的转诊申请"
                      : "当前没有需要处理的转诊申请"
                  }
                  action={
                    userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN"
                      ? { label: "新建转诊", href: "/referrals/new" }
                      : undefined
                  }
                />
              )
            ) : (
              referrals.map((referral) => (
                <Link
                  key={referral.id}
                  href={`/referrals/${referral.id}`}
                  className="px-6 py-4 hover:bg-gray-50 transition-colors block"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm font-mono text-gray-500">
                          {referral.referralNumber}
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
                      <div className="flex items-center gap-4">
                        <span className="font-medium text-gray-900">
                          {referral.patient.name}
                        </span>
                        <span className="text-sm text-gray-500">
                          {referral.targetDepartment?.name || "未分配科室"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1 truncate">
                        {referral.chiefComplaint}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        提交人: {referral.creator.name} ·{" "}
                        {formatDateTime(referral.createdAt)}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 flex-shrink-0 ml-4" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
