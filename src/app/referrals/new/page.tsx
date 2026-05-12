"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/Button";
import { Loading, PageLoading } from "@/components/Loading";
import { ErrorState } from "@/components/EmptyState";
import { URGENCY_LEVEL_LABELS, SPECIALTY_LABELS } from "@/types";
import {
  ArrowLeft,
  ArrowRight,
  UserPlus,
  Search,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import type { UrgencyLevel, Specialty } from "@/types";

interface Patient {
  id: string;
  name: string;
  idCard: string;
  gender: string;
  age: number;
  phone?: string | null;
}

interface Department {
  id: string;
  name: string;
  specialty: Specialty;
}

export default function NewReferralPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    patientId: "",
    targetDepartmentId: "",
    chiefComplaint: "",
    medicalHistory: "",
    currentMedications: "",
    physicalExamination: "",
    diagnosis: "",
    urgencyLevel: "MEDIUM" as UrgencyLevel,
    referralReason: "",
    notes: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [showPatientModal, setShowPatientModal] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: "",
    idCard: "",
    gender: "男" as "男" | "女",
    age: "",
    phone: "",
    address: "",
  });
  const [creatingPatient, setCreatingPatient] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      fetchData();
    }
  }, [status]);

  const fetchData = async () => {
    try {
      const [deptsRes, patientsRes] = await Promise.all([
        fetch("/api/departments"),
        fetch("/api/patients"),
      ]);

      const deptsData = await deptsRes.json();
      const patientsData = await patientsRes.json();

      if (deptsData.success) {
        setDepartments(deptsData.data);
      }
      if (patientsData.success) {
        setPatients(patientsData.data);
      }
    } catch (err) {
      setError("加载数据失败");
    } finally {
      setLoading(false);
    }
  };

  const searchPatients = async () => {
    if (!patientSearch.trim()) {
      const res = await fetch("/api/patients");
      const data = await res.json();
      if (data.success) {
        setPatients(data.data);
      }
      return;
    }

    const res = await fetch(`/api/patients?search=${encodeURIComponent(patientSearch)}`);
    const data = await res.json();
    if (data.success) {
      setPatients(data.data);
    }
  };

  useEffect(() => {
    const timer = setTimeout(searchPatients, 300);
    return () => clearTimeout(timer);
  }, [patientSearch]);

  const selectPatient = (patient: Patient) => {
    setFormData((prev) => ({ ...prev, patientId: patient.id }));
    setShowPatientModal(false);
  };

  const createPatient = async () => {
    setCreatingPatient(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newPatient,
          age: parseInt(newPatient.age),
        }),
      });

      const data = await res.json();
      if (data.success) {
        setFormData((prev) => ({ ...prev, patientId: data.data.id }));
        setPatients((prev) => [data.data, ...prev]);
        setShowPatientModal(false);
        setShowNewPatient(false);
        setNewPatient({
          name: "",
          idCard: "",
          gender: "男",
          age: "",
          phone: "",
          address: "",
        });
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("创建患者失败");
    } finally {
      setCreatingPatient(false);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.patientId) errors.patientId = "请选择患者";
    if (!formData.targetDepartmentId) errors.targetDepartmentId = "请选择目标科室";
    if (!formData.chiefComplaint.trim()) errors.chiefComplaint = "主诉不能为空";
    if (!formData.medicalHistory.trim()) errors.medicalHistory = "病史不能为空";
    if (!formData.referralReason.trim()) errors.referralReason = "转诊理由不能为空";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (data.success) {
        router.push(`/referrals/${data.data.id}`);
      } else {
        setError(data.error || "提交失败");
      }
    } catch (err) {
      setError("网络错误，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "loading") {
    return <PageLoading />;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const userRole = (session?.user as any)?.role;
  if (userRole !== "GENERAL_PRACTITIONER" && userRole !== "ADMIN") {
    return (
      <AppLayout>
        <ErrorState message="您没有权限创建转诊申请" />
      </AppLayout>
    );
  }

  const selectedPatient = patients.find((p) => p.id === formData.patientId);

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link
            href="/referrals"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">新建转诊申请</h1>
            <p className="text-gray-500 mt-1">填写患者信息和转诊理由</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        )}

        {loading ? (
          <PageLoading />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                患者信息
              </h2>

              {selectedPatient ? (
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Check className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {selectedPatient.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {selectedPatient.gender} · {selectedPatient.age}岁 ·{" "}
                        {selectedPatient.idCard}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, patientId: "" }))
                    }
                    className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPatientModal(true)}
                  className={`w-full p-6 border-2 border-dashed rounded-lg transition-colors flex items-center justify-center gap-3 ${
                    formErrors.patientId
                      ? "border-red-300 bg-red-50"
                      : "border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                  }`}
                >
                  <UserPlus
                    className={`w-6 h-6 ${
                      formErrors.patientId ? "text-red-400" : "text-gray-400"
                    }`}
                  />
                  <span
                    className={`text-sm ${
                      formErrors.patientId
                        ? "text-red-600"
                        : "text-gray-500"
                    }`}
                  >
                    {formErrors.patientId || "点击选择或添加患者"}
                  </span>
                </button>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                转诊信息
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    目标科室 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.targetDepartmentId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        targetDepartmentId: e.target.value,
                      }))
                    }
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      formErrors.targetDepartmentId
                        ? "border-red-300"
                        : "border-gray-200"
                    }`}
                  >
                    <option value="">请选择科室</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.targetDepartmentId && (
                    <p className="text-xs text-red-500 mt-1">
                      {formErrors.targetDepartmentId}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    紧急程度 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.urgencyLevel}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        urgencyLevel: e.target.value as UrgencyLevel,
                      }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Object.entries(URGENCY_LEVEL_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  主诉 <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.chiefComplaint}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      chiefComplaint: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="描述患者主要症状"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                    formErrors.chiefComplaint
                      ? "border-red-300"
                      : "border-gray-200"
                  }`}
                />
                {formErrors.chiefComplaint && (
                  <p className="text-xs text-red-500 mt-1">
                    {formErrors.chiefComplaint}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  现病史 <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.medicalHistory}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      medicalHistory: e.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="详细描述患者病史"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                    formErrors.medicalHistory
                      ? "border-red-300"
                      : "border-gray-200"
                  }`}
                />
                {formErrors.medicalHistory && (
                  <p className="text-xs text-red-500 mt-1">
                    {formErrors.medicalHistory}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  体格检查
                </label>
                <textarea
                  value={formData.physicalExamination}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      physicalExamination: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="体格检查结果（可选）"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  初步诊断
                </label>
                <textarea
                  value={formData.diagnosis}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      diagnosis: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="初步诊断意见（可选）"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  目前用药
                </label>
                <textarea
                  value={formData.currentMedications}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      currentMedications: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="患者目前正在使用的药物（可选）"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  转诊理由 <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.referralReason}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      referralReason: e.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="说明转诊的原因和目的"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
                    formErrors.referralReason
                      ? "border-red-300"
                      : "border-gray-200"
                  }`}
                />
                {formErrors.referralReason && (
                  <p className="text-xs text-red-500 mt-1">
                    {formErrors.referralReason}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  备注
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      notes: e.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="其他需要说明的信息（可选）"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Link href="/referrals">
                <Button variant="secondary" type="button">
                  取消
                </Button>
              </Link>
              <Button type="submit" loading={submitting}>
                提交转诊申请
              </Button>
            </div>
          </form>
        )}
      </div>

      {showPatientModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                选择患者
              </h2>
              <button
                onClick={() => {
                  setShowPatientModal(false);
                  setShowNewPatient(false);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {showNewPatient ? (
              <div className="p-6 space-y-4 overflow-auto">
                <h3 className="font-medium text-gray-900">添加新患者</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      姓名 *
                    </label>
                    <input
                      type="text"
                      value={newPatient.name}
                      onChange={(e) =>
                        setNewPatient((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      性别 *
                    </label>
                    <select
                      value={newPatient.gender}
                      onChange={(e) =>
                        setNewPatient((prev) => ({
                          ...prev,
                          gender: e.target.value as "男" | "女",
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    >
                      <option value="男">男</option>
                      <option value="女">女</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      年龄 *
                    </label>
                    <input
                      type="number"
                      value={newPatient.age}
                      onChange={(e) =>
                        setNewPatient((prev) => ({
                          ...prev,
                          age: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      身份证号 *
                    </label>
                    <input
                      type="text"
                      value={newPatient.idCard}
                      onChange={(e) =>
                        setNewPatient((prev) => ({
                          ...prev,
                          idCard: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      手机号
                    </label>
                    <input
                      type="tel"
                      value={newPatient.phone}
                      onChange={(e) =>
                        setNewPatient((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    地址
                  </label>
                  <input
                    type="text"
                    value={newPatient.address}
                    onChange={(e) =>
                      setNewPatient((prev) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    variant="secondary"
                    onClick={() => setShowNewPatient(false)}
                  >
                    取消
                  </Button>
                  <Button onClick={createPatient} loading={creatingPatient}>
                    确认添加
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      placeholder="搜索姓名、身份证号、手机号..."
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-auto">
                  {patients.length === 0 ? (
                    <div className="p-12 text-center">
                      <p className="text-gray-500">未找到匹配的患者</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50">
                      {patients.map((patient) => (
                        <button
                          key={patient.id}
                          onClick={() => selectPatient(patient)}
                          className="w-full px-6 py-4 hover:bg-gray-50 transition-colors text-left flex items-center justify-between"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {patient.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              {patient.gender} · {patient.age}岁 ·{" "}
                              {patient.idCard}
                            </p>
                          </div>
                          <ArrowRight className="w-5 h-5 text-gray-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-gray-100">
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => setShowNewPatient(true)}
                  >
                    <UserPlus className="w-4 h-4" />
                    添加新患者
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
