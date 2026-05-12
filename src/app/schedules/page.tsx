"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/Button";
import { Loading, PageLoading } from "@/components/Loading";
import { EmptyState, ErrorState } from "@/components/EmptyState";
import { SPECIALTY_LABELS } from "@/types";
import { formatDate } from "@/lib/utils";
import {
  Plus,
  Calendar,
  Clock,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
  User,
} from "lucide-react";
import type { Specialty } from "@/types";

interface Department {
  id: string;
  name: string;
  specialty: Specialty;
  description?: string | null;
}

interface NurseUser {
  id: string;
  name: string;
  email: string;
  role: string;
  specialty?: string;
}

interface Patient {
  id: string;
  name: string;
  idCard: string;
  gender: string;
  age: number;
}

interface ReferralWithPatient {
  id: string;
  referralNumber: string;
  status: string;
  patient: Patient;
}

interface ScheduleListItem {
  id: string;
  departmentId: string;
  nurseId?: string | null;
  date: string;
  startTime: string;
  endTime: string;
  maxPatients: number;
  currentPatients: number;
  isActive: boolean;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  department: Department;
  nurse?: { id: string; name: string } | null;
  referrals: ReferralWithPatient[];
}

export default function SchedulesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [schedules, setSchedules] = useState<ScheduleListItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [nurses, setNurses] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  const [newSchedule, setNewSchedule] = useState({
    departmentId: "",
    nurseId: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "08:00",
    endTime: "12:00",
    maxPatients: 10,
    notes: "",
  });

  const userRole = (session?.user as any)?.role;
  const userSpecialty = (session?.user as any)?.specialty;

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/schedules?date=${selectedDate}`);
      const data = await res.json();

      if (data.success) {
        setSchedules(data.data);
      } else {
        setError(data.error || "加载失败");
      }
    } catch (err) {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    const res = await fetch("/api/departments");
    const data = await res.json();
    if (data.success) {
      setDepartments(data.data);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      fetchSchedules();
      fetchDepartments();
    }
  }, [status, selectedDate]);

  useEffect(() => {
    if (status === "authenticated") {
      if (userRole === "SPECIALIST_NURSE" && userSpecialty) {
        const dept = departments.find((d) => d.specialty === userSpecialty);
        if (dept) {
          setNewSchedule((prev) => ({ ...prev, departmentId: dept.id }));
        }
      }
    }
  }, [status, departments]);

  const handleCreateSchedule = async () => {
    if (!newSchedule.departmentId) {
      alert("请选择科室");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSchedule),
      });

      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setNewSchedule({
          departmentId: "",
          nurseId: "",
          date: new Date().toISOString().split("T")[0],
          startTime: "08:00",
          endTime: "12:00",
          maxPatients: 10,
          notes: "",
        });
        fetchSchedules();
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("创建失败");
    } finally {
      setCreating(false);
    }
  };

  const changeDate = (days: number) => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + days);
    setSelectedDate(date.toISOString().split("T")[0]);
  };

  if (status === "loading") {
    return <PageLoading />;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  if (userRole !== "SPECIALIST_NURSE" && userRole !== "ADMIN") {
    return (
      <AppLayout>
        <ErrorState message="您没有权限查看排班管理" />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">排班管理</h1>
            <p className="text-gray-500 mt-1">查看和管理专科接收排班</p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4" />
            新建排班
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => changeDate(-1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div className="text-center min-w-40">
                <p className="font-semibold text-gray-900">
                  {formatDate(selectedDate)}
                </p>
              </div>
              <button
                onClick={() => changeDate(1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-50">
            {loading ? (
              <div className="py-12">
                <Loading size="lg" />
              </div>
            ) : error ? (
              <ErrorState message={error} />
            ) : schedules.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-8 h-8 text-gray-400" />}
                title="暂无排班"
                description="当前日期没有排班安排，点击右上角按钮创建新的排班"
                action={{ label: "新建排班", href: "#" }}
              />
            ) : (
              schedules.map((schedule) => (
                <div key={schedule.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-gray-900">
                            {schedule.department.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            {SPECIALTY_LABELS[schedule.department.specialty]}
                          </span>
                          {schedule.isActive ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              可预约
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                              已禁用
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {schedule.startTime} - {schedule.endTime}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {schedule.currentPatients}/{schedule.maxPatients}
                          </span>
                          {schedule.nurse && (
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {schedule.nurse.name}
                            </span>
                          )}
                        </div>
                        {schedule.notes && (
                          <p className="text-sm text-gray-500 mt-2">
                            {schedule.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {schedule.referrals.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        已预约患者 ({schedule.referrals.length})
                      </p>
                      <div className="space-y-2">
                        {schedule.referrals.map((referral) => (
                          <div
                            key={referral.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          >
                            <div>
                              <p className="font-medium text-gray-900">
                                {referral.patient.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {referral.referralNumber}
                              </p>
                            </div>
                            <a
                              href={`/referrals/${referral.id}`}
                              className="text-sm text-blue-600 hover:text-blue-700"
                            >
                              查看详情
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                新建排班
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  科室 <span className="text-red-500">*</span>
                </label>
                <select
                  value={newSchedule.departmentId}
                  onChange={(e) =>
                    setNewSchedule((prev) => ({
                      ...prev,
                      departmentId: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={userRole === "SPECIALIST_NURSE"}
                >
                  <option value="">请选择科室</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newSchedule.date}
                    onChange={(e) =>
                      setNewSchedule((prev) => ({
                        ...prev,
                        date: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    最大接诊人数 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={newSchedule.maxPatients}
                    onChange={(e) =>
                      setNewSchedule((prev) => ({
                        ...prev,
                        maxPatients: parseInt(e.target.value) || 10,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    开始时间 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={newSchedule.startTime}
                    onChange={(e) =>
                      setNewSchedule((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    结束时间 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={newSchedule.endTime}
                    onChange={(e) =>
                      setNewSchedule((prev) => ({
                        ...prev,
                        endTime: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  备注
                </label>
                <textarea
                  value={newSchedule.notes}
                  onChange={(e) =>
                    setNewSchedule((prev) => ({
                      ...prev,
                      notes: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="可选，填写排班备注信息"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                取消
              </Button>
              <Button onClick={handleCreateSchedule} loading={creating}>
                创建排班
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
