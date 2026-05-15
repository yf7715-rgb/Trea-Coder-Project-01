'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Calendar, Dumbbell, Activity, Phone, Mail, User, CalendarDays, Clock, ChevronRight, Edit2 } from 'lucide-react'
import Link from 'next/link'
import { formatDate, getStatusColor, getStatusText } from '@/lib/utils'

interface Course {
  id: string
  name: string
}

interface Schedule {
  id: string
  date: string
  startTime: string
  course: Course
}

interface Booking {
  id: string
  status: string
  checkInTime: string | null
  schedule: Schedule
}

interface Trainer {
  id: string
  name: string
}

interface TrainingRecord {
  id: string
  date: string
  duration: number
  content: string
  notes: string | null
  nextPlan: string | null
  trainer: Trainer
}

interface BodyMeasurement {
  id: string
  date: string
  height: number | null
  weight: number | null
  bmi: number | null
  bodyFat: number | null
  muscleMass: number | null
  waist: number | null
  hip: number | null
  chest: number | null
  arm: number | null
  thigh: number | null
}

interface Member {
  id: string
  memberNumber: string
  name: string
  phone: string
  email: string | null
  gender: string
  membershipType: string
  membershipStart: string
  membershipEnd: string
  status: string
  totalClasses: number
  usedClasses: number
  remainingClasses: number
  bookings: Booking[]
  trainingRecords: TrainingRecord[]
  bodyMeasurements: BodyMeasurement[]
}

export default function MemberDetailPage({ params }: { params: { id: string } }) {
  const [member, setMember] = useState<Member | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'bookings' | 'training' | 'measurements'>('bookings')

  useEffect(() => {
    fetchMember()
  }, [params.id])

  const fetchMember = async () => {
    try {
      const res = await fetch(`/api/members/${params.id}`)
      const data = await res.json()
      setMember(data)
    } catch (error) {
      console.error('Failed to fetch member:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!member) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <User className="w-16 h-16 text-gray-300 mb-4" />
        <p className="text-gray-500">会员不存在</p>
        <Link href="/members" className="mt-4 text-primary-600 hover:text-primary-700">
          返回会员列表
        </Link>
      </div>
    )
  }

  const membershipDaysLeft = Math.ceil(
    (new Date(member.membershipEnd).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/members"
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft size={20} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">会员详情</h1>
          <p className="text-gray-500 mt-1">{member.memberNumber}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{member.name[0]}</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{member.name}</h2>
              <div className="flex items-center gap-4 mt-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(member.status)}`}>
                  {getStatusText(member.status)}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                  {member.membershipType}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{member.totalClasses}</p>
              <p className="text-sm text-gray-500">总课时</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{member.usedClasses}</p>
              <p className="text-sm text-gray-500">已使用</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{member.remainingClasses}</p>
              <p className="text-sm text-gray-500">剩余课时</p>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <p className="text-2xl font-bold text-orange-600">{membershipDaysLeft}</p>
              <p className="text-sm text-gray-500">剩余天数</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Phone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">手机号</p>
              <p className="font-medium text-gray-900">{member.phone}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <Mail className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">邮箱</p>
              <p className="font-medium text-gray-900">{member.email || '-'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">注册日期</p>
              <p className="font-medium text-gray-900">{formatDate(member.membershipStart)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">到期日期</p>
              <p className="font-medium text-gray-900">{formatDate(member.membershipEnd)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'bookings'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Calendar size={18} />
              预约记录
              <span className="px-2 py-0.5 bg-gray-200 rounded-full text-xs">
                {member.bookings.length}
              </span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('training')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'training'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Dumbbell size={18} />
              训练记录
              <span className="px-2 py-0.5 bg-gray-200 rounded-full text-xs">
                {member.trainingRecords.length}
              </span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('measurements')}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === 'measurements'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Activity size={18} />
              体测明细
              <span className="px-2 py-0.5 bg-gray-200 rounded-full text-xs">
                {member.bodyMeasurements.length}
              </span>
            </div>
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              {member.bookings.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无预约记录</p>
                </div>
              ) : (
                member.bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                        <Calendar size={20} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{booking.schedule.course.name}</p>
                        <p className="text-sm text-gray-500">
                          {formatDate(booking.schedule.date)} {booking.schedule.startTime}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`badge ${getStatusColor(booking.status)}`}>
                        {getStatusText(booking.status)}
                      </span>
                      <ChevronRight size={16} className="text-gray-400" />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'training' && (
            <div className="space-y-4">
              {member.trainingRecords.length === 0 ? (
                <div className="text-center py-12">
                  <Dumbbell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无训练记录</p>
                </div>
              ) : (
                member.trainingRecords.map((record) => (
                  <div
                    key={record.id}
                    className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                          <Dumbbell size={20} className="text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{formatDate(record.date)}</p>
                          <p className="text-sm text-gray-500">教练: {record.trainer.name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Clock size={14} />
                        {record.duration} 分钟
                      </div>
                    </div>
                    <div className="mt-4 space-y-2">
                      <div>
                        <p className="text-xs text-gray-500 font-medium">训练内容</p>
                        <p className="text-sm text-gray-700">{record.content}</p>
                      </div>
                      {record.notes && (
                        <div>
                          <p className="text-xs text-gray-500 font-medium">备注</p>
                          <p className="text-sm text-gray-700">{record.notes}</p>
                        </div>
                      )}
                      {record.nextPlan && (
                        <div>
                          <p className="text-xs text-blue-600 font-medium">下次计划</p>
                          <p className="text-sm text-blue-700">{record.nextPlan}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'measurements' && (
            <div className="space-y-4">
              {member.bodyMeasurements.length === 0 ? (
                <div className="text-center py-12">
                  <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无体测记录</p>
                </div>
              ) : (
                member.bodyMeasurements.map((measurement) => (
                  <div
                    key={measurement.id}
                    className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                          <Activity size={20} className="text-purple-600" />
                        </div>
                        <p className="font-medium text-gray-900">{formatDate(measurement.date)}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {measurement.height !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.height}</p>
                          <p className="text-xs text-gray-500">身高 (cm)</p>
                        </div>
                      )}
                      {measurement.weight !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.weight}</p>
                          <p className="text-xs text-gray-500">体重 (kg)</p>
                        </div>
                      )}
                      {measurement.bmi !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.bmi.toFixed(1)}</p>
                          <p className="text-xs text-gray-500">BMI</p>
                        </div>
                      )}
                      {measurement.bodyFat !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.bodyFat}%</p>
                          <p className="text-xs text-gray-500">体脂率</p>
                        </div>
                      )}
                      {measurement.muscleMass !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.muscleMass}</p>
                          <p className="text-xs text-gray-500">肌肉量 (kg)</p>
                        </div>
                      )}
                      {measurement.waist !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.waist}</p>
                          <p className="text-xs text-gray-500">腰围 (cm)</p>
                        </div>
                      )}
                      {measurement.hip !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.hip}</p>
                          <p className="text-xs text-gray-500">臀围 (cm)</p>
                        </div>
                      )}
                      {measurement.chest !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.chest}</p>
                          <p className="text-xs text-gray-500">胸围 (cm)</p>
                        </div>
                      )}
                      {measurement.arm !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.arm}</p>
                          <p className="text-xs text-gray-500">臂围 (cm)</p>
                        </div>
                      )}
                      {measurement.thigh !== null && (
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-lg font-bold text-gray-900">{measurement.thigh}</p>
                          <p className="text-xs text-gray-500">腿围 (cm)</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
