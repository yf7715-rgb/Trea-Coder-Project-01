"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/Button";
import { Loading, PageLoading } from "@/components/Loading";
import { ErrorState } from "@/components/EmptyState";
import {
  REFERRAL_STATUS_LABELS,
  URGENCY_LEVEL_LABELS,
  REFERRAL_STATUS_COLORS,
  URGENCY_LEVEL_COLORS,
} from "@/types";
import { formatDateTime, formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  User,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  MessageSquare,
  Calendar,
  Play,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import type { ReferralStatus, UrgencyLevel } from "@/types";

interface Patient {
  id: string;
  name: string;
  idCard: string;
  gender: string;
  age: number;
  phone?: string | null;
  address?: string | null;
}

interface Department {
  id: string;
  name: string;
  specialty: string;
  description?: string | null;
}

interface Schedule {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  maxPatients: number;
  currentPatients: number;
  isActive: boolean;
  notes?: string | null;
}

interface StatusLogUser {
  id: string;
  name: string;
}

interface StatusLog {
  id: string;
  referralId: string;
  userId: string;
  fromStatus?: string | null;
  toStatus: string;
  reason?: string | null;
  createdAt: string;
  user: StatusLogUser;
}

interface SupplementalInfo {
  id: string;
  referralId: string;
  requestUserId: string;
  responseUserId?: string | null;
  requestContent: string;
  responseContent?: string | null;
  requestedAt: string;
  respondedAt?: string | null;
  requestUser: StatusLogUser;
  responseUser?: StatusLogUser | null;
}

interface ReferralDetail {
  id: string;
  patientId: string;
  createdBy: string;
  handledBy?: string | null;
  targetDepartmentId?: string | null;
  scheduleId?: string | null;
  referralNumber: string;
  chiefComplaint: string;
  medicalHistory: string;
  currentMedications?: string | null;
  physicalExamination?: string | null;
  diagnosis?: string | null;
  urgencyLevel: ReferralStatus;
  status: ReferralStatus;
  rejectionReason?: string | null;
  additionalInfoRequest?: string | null;
  referralReason: string;
  notes?: string | null;
  appointmentTime?: string | null;
  createdAt: string;
  updatedAt: string;
  patient: Patient;
  creator: { id: string; name: string; email: string };
  handler?: { id: string; name: string; email: string } | null;
  targetDepartment?: Department | null;
  schedule?: Schedule | null;
  statusLogs: StatusLog[];
  supplementalInfos: SupplementalInfo[];
}

interface ScheduleOption {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  maxPatients: number;
  currentPatients: number;
}

export default function ReferralDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [referral, setReferral] = useState<ReferralDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [showActionModal, setShowActionModal] = useState<string | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState("");
  const [schedules, setSchedules] = useState<ScheduleOption[]>([]);

  const fetchReferral = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/referrals/${params.id}`);
      const data = await res.json();

      if (data.success) {
        setReferral(data.data);
      } else {
        setError(data.error || "加载失败");
      }
    } catch (err) {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const fetchSchedules = async () => {
    if (!referral?.targetDepartmentId) return;

    const today = new Date();
    const oneWeekLater = new Date();
    oneWeekLater.setDate(today.getDate() + 7);

    const startDate = today.toISOString().split("T")[0];
    const endDate = oneWeekLater.toISOString().split("T")[0];

    const res = await fetch(
      `/api/schedules?departmentId=${referral.targetDepartmentId}&startDate=${startDate}&endDate=${endDate}`
    );
    const data = await res.json();
    if (data.success) {
      const now = new Date();
      setSchedules(
        data.data.filter((s: ScheduleOption) => {
          if (s.currentPatients >= s.maxPatients) return false;
          const scheduleDate = new Date(s.date);
          const scheduleEndTime = new Date(`${s.date.split("T")[0]}T${s.endTime}`);
          if (scheduleDate.toDateString() === now.toDateString()) {
            return scheduleEndTime > now;
          }
          return scheduleDate >= now;
        })
      );
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      fetchReferral();
    }
  }, [status, params.id]);

  useEffect(() => {
    if (referral) {
      fetchSchedules();
    }
  }, [referral?.targetDepartmentId]);

  if (status === "loading") {
    return <PageLoading />;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const userRole = (session?.user as any)?.role;

  const canAccept =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    referral?.status === "SUBMITTED";
  const canReject =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    (referral?.status === "SUBMITTED" || referral?.status === "PENDING_REVIEW");
  const canRequestInfo =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    (referral?.status === "SUBMITTED" || referral?.status === "PENDING_REVIEW");
  const canSchedule =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    referral?.status === "ACCEPTED";
  const canStartTreatment =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    (referral?.status === "ACCEPTED" || referral?.status === "SCHEDULED");
  const canComplete =
    (userRole === "SPECIALIST_NURSE" || userRole === "ADMIN") &&
    referral?.status === "IN_PROGRESS";
  const canCancel =
    (userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN") &&
    (referral?.status === "SUBMITTED" ||
      referral?.status === "NEEDS_MORE_INFO" ||
      referral?.status === "SCHEDULED");
  const canResubmit =
    (userRole === "GENERAL_PRACTITIONER" || userRole === "ADMIN") &&
    referral?.status === "NEEDS_MORE_INFO";

  const handleAction = async (action: string) => {
    setActionLoading(action);

    try {
      const body: any = { action };
      if (action === "reject" && actionReason) {
        body.reason = actionReason;
      }
      if (action === "requestInfo" && actionReason) {
        body.additionalInfo = actionReason;
      }
      if (action === "resubmit" && actionReason) {
        body.reason = actionReason;
      }
      if (action === "schedule" && selectedSchedule) {
        body.scheduleId = selectedSchedule;
      }

      const res = await fetch(`/api/referrals/${params.id}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.success) {
        setReferral(data.data);
        setShowActionModal(null);
        setActionReason("");
        setSelectedSchedule("");
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("操作失败");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return <PageLoading />;
  }

  if (error || !referral) {
    return (
      <AppLayout>
        <ErrorState message={error || "转诊记录不存在"} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link
            href="/referrals"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                转诊详情
              </h1>
              <span className="font-mono text-sm text-gray-500">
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
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {canAccept && (
            <Button onClick={() => setShowActionModal("accept")}>
              <CheckCircle className="w-4 h-4" />
              接收
            </Button>
          )}
          {canReject && (
            <Button
              variant="danger"
              onClick={() => setShowActionModal("reject")}
            >
              <XCircle className="w-4 h-4" />
              拒绝
            </Button>
          )}
          {canRequestInfo && (
            <Button
              variant="secondary"
              onClick={() => setShowActionModal("requestInfo")}
            >
              <MessageSquare className="w-4 h-4" />
              退回补充材料
            </Button>
          )}
          {canSchedule && (
            <Button onClick={() => setShowActionModal("schedule")}>
              <Calendar className="w-4 h-4" />
              安排就诊
            </Button>
          )}
          {canStartTreatment && (
            <Button onClick={() => handleAction("startTreatment")}>
              <Play className="w-4 h-4" />
              开始诊疗
            </Button>
          )}
          {canComplete && (
            <Button
              variant="secondary"
              onClick={() => handleAction("complete")}
            >
              <Check className="w-4 h-4" />
              完成诊疗
            </Button>
          )}
          {canResubmit && (
            <Button onClick={() => setShowActionModal("resubmit")}>
              <FileText className="w-4 h-4" />
              补充材料后重新提交
            </Button>
          )}
          {canCancel && (
            <Button
              variant="ghost"
              onClick={() => handleAction("cancel")}
            >
              <X className="w-4 h-4" />
              取消转诊
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-gray-400" />
                患者信息
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">姓名</p>
                  <p className="font-medium">{referral.patient.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">性别</p>
                  <p className="font-medium">{referral.patient.gender}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">年龄</p>
                  <p className="font-medium">{referral.patient.age}岁</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">身份证号</p>
                  <p className="font-medium font-mono text-sm">
                    {referral.patient.idCard}
                  </p>
                </div>
                {referral.patient.phone && (
                  <div>
                    <p className="text-sm text-gray-500">联系电话</p>
                    <p className="font-medium">{referral.patient.phone}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-400" />
                转诊信息
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">主诉</p>
                  <p className="text-gray-900">{referral.chiefComplaint}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">现病史</p>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {referral.medicalHistory}
                  </p>
                </div>
                {referral.physicalExamination && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">体格检查</p>
                    <p className="text-gray-900 whitespace-pre-wrap">
                      {referral.physicalExamination}
                    </p>
                  </div>
                )}
                {referral.diagnosis && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">初步诊断</p>
                    <p className="text-gray-900">{referral.diagnosis}</p>
                  </div>
                )}
                {referral.currentMedications && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">目前用药</p>
                    <p className="text-gray-900 whitespace-pre-wrap">
                      {referral.currentMedications}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500 mb-1">转诊理由</p>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {referral.referralReason}
                  </p>
                </div>
                {referral.notes && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">备注</p>
                    <p className="text-gray-900 whitespace-pre-wrap">
                      {referral.notes}
                    </p>
                  </div>
                )}
                {referral.additionalInfoRequest && (
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <p className="text-sm font-medium text-orange-800 mb-1">
                      需要补充的材料
                    </p>
                    <p className="text-sm text-orange-700">
                      {referral.additionalInfoRequest}
                    </p>
                  </div>
                )}
                {referral.rejectionReason && (
                  <div className="p-4 bg-red-50 rounded-lg">
                    <p className="text-sm font-medium text-red-800 mb-1">
                      拒绝原因
                    </p>
                    <p className="text-sm text-red-700">
                      {referral.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-400" />
                流转信息
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">目标科室</p>
                  <p className="font-medium">
                    {referral.targetDepartment?.name || "-"}
                  </p>
                </div>
                {referral.schedule && (
                  <div>
                    <p className="text-sm text-gray-500">预约时间</p>
                    <p className="font-medium">
                      {formatDate(referral.schedule.date)}{" "}
                      {referral.schedule.startTime} -{" "}
                      {referral.schedule.endTime}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500">提交人</p>
                  <p className="font-medium">{referral.creator.name}</p>
                </div>
                {referral.handler && (
                  <div>
                    <p className="text-sm text-gray-500">处理人</p>
                    <p className="font-medium">{referral.handler.name}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500">提交时间</p>
                  <p className="font-medium text-sm">
                    {formatDateTime(referral.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">更新时间</p>
                  <p className="font-medium text-sm">
                    {formatDateTime(referral.updatedAt)}
                  </p>
                </div>
              </div>
            </div>

            {referral.supplementalInfos && referral.supplementalInfos.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-gray-400" />
                  补充材料记录
                </h2>
                <div className="space-y-4">
                  {referral.supplementalInfos.map((info) => (
                    <div
                      key={info.id}
                      className="border border-gray-100 rounded-lg overflow-hidden"
                    >
                      <div className="p-3 bg-orange-50 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-orange-800">
                            {info.requestUser.name} 请求补充材料
                          </span>
                          <span className="text-xs text-orange-600">
                            {formatDateTime(info.requestedAt)}
                          </span>
                        </div>
                        <p className="text-sm text-orange-700">
                          {info.requestContent}
                        </p>
                      </div>
                      {info.responseContent && (
                        <div className="p-3 bg-green-50">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-green-800">
                              {info.responseUser?.name} 补充提交
                            </span>
                            {info.respondedAt && (
                              <span className="text-xs text-green-600">
                                {formatDateTime(info.respondedAt)}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-green-700">
                            {info.responseContent}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                状态流转
              </h2>
              <div className="relative">
                {referral.statusLogs.map((log, index) => (
                  <div key={log.id} className="flex gap-4 pb-6 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          index === 0 ? "bg-blue-600" : "bg-gray-300"
                        }`}
                      />
                      {index < referral.statusLogs.length - 1 && (
                        <div className="w-px h-full bg-gray-200 mt-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            REFERRAL_STATUS_COLORS[log.toStatus as keyof typeof REFERRAL_STATUS_COLORS]
                          }`}
                        >
                          {
                            REFERRAL_STATUS_LABELS[log.toStatus as keyof typeof REFERRAL_STATUS_LABELS]
                          }
                        </span>
                        <span className="text-xs text-gray-500">
                          {log.user.name}
                        </span>
                      </div>
                      {log.reason && (
                        <p className="text-sm text-gray-600 mt-1">
                          {log.reason}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDateTime(log.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showActionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                {showActionModal === "reject" && "拒绝转诊"}
                {showActionModal === "requestInfo" && "退回补充材料"}
                {showActionModal === "resubmit" && "补充材料重新提交"}
                {showActionModal === "accept" && "确认接收"}
                {showActionModal === "schedule" && "安排就诊"}
              </h2>
              <button
                onClick={() => {
                  setShowActionModal(null);
                  setActionReason("");
                  setSelectedSchedule("");
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6">
              {(showActionModal === "reject" ||
                showActionModal === "requestInfo" ||
                showActionModal === "resubmit") && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {showActionModal === "reject" && "拒绝原因"}
                    {showActionModal === "requestInfo" && "需要补充的信息"}
                    {showActionModal === "resubmit" && "补充材料内容"}
                    <span className="text-red-500"> *</span>
                  </label>
                  <textarea
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    rows={4}
                    placeholder={
                      showActionModal === "reject"
                        ? "请说明拒绝的原因..."
                        : showActionModal === "requestInfo"
                        ? "请说明需要补充哪些材料或信息..."
                        : "请填写补充的材料内容..."
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                </div>
              )}

              {showActionModal === "accept" && (
                <p className="text-gray-600">
                  确认接收该转诊申请吗？接收后可以安排患者就诊。
                </p>
              )}

              {showActionModal === "schedule" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    选择排班 <span className="text-red-500">*</span>
                  </label>
                  {schedules.length === 0 ? (
                    <p className="text-gray-500 text-sm">
                      当前没有可用的排班，请先创建排班。
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-auto">
                      {schedules.map((schedule) => (
                        <label
                          key={schedule.id}
                          className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                            selectedSchedule === schedule.id
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="schedule"
                            value={schedule.id}
                            checked={selectedSchedule === schedule.id}
                            onChange={(e) =>
                              setSelectedSchedule(e.target.value)
                            }
                            className="text-blue-600"
                          />
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">
                              {formatDate(schedule.date)}
                            </p>
                            <p className="text-sm text-gray-500">
                              {schedule.startTime} - {schedule.endTime}
                            </p>
                          </div>
                          <span className="text-xs text-gray-400">
                            {schedule.currentPatients}/{schedule.maxPatients}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowActionModal(null);
                  setActionReason("");
                  setSelectedSchedule("");
                }}
              >
                取消
              </Button>
              <Button
                variant={showActionModal === "reject" ? "danger" : "primary"}
                onClick={() => handleAction(showActionModal)}
                loading={actionLoading === showActionModal}
                disabled={
                  (showActionModal === "reject" ||
                    showActionModal === "requestInfo" ||
                    showActionModal === "resubmit") &&
                  !actionReason.trim()
                }
              >
                确认
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
