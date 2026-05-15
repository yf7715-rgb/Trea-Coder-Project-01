'use client'

import { useState, useEffect } from 'react'
import { Plus, CheckCircle, XCircle, UserCheck, Clock } from 'lucide-react'
import DataTable from '@/components/DataTable'
import Badge from '@/components/Badge'
import Modal from '@/components/Modal'
import { formatDate, formatDateTime, getStatusColor, getStatusText } from '@/lib/utils'

interface Member {
  id: string
  name: string
  phone: string
}

interface Course {
  id: string
  name: string
}

interface Schedule {
  id: string
  date: Date
  startTime: string
  course: Course
}

interface Booking {
  id: string
  status: string
  checkInTime: Date | null
  createdAt: Date
  member: Member
  schedule: Schedule
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const [formData, setFormData] = useState({
    memberId: '',
    scheduleId: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [bookingsRes, membersRes, schedulesRes] = await Promise.all([
        fetch('/api/bookings'),
        fetch('/api/members'),
        fetch('/api/schedules/available')
      ])
      const bookingsData = await bookingsRes.json()
      const membersData = await membersRes.json()
      const schedulesData = await schedulesRes.json()
      setBookings(bookingsData)
      setMembers(membersData)
      setSchedules(schedulesData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      if (res.ok) {
        fetchData()
        setShowModal(false)
      }
    } catch (error) {
      console.error('Failed to create booking:', error)
    }
  }

  const handleCheckIn = async (id: string) => {
    try {
      const res = await fetch(`/api/bookings/${id}/checkin`, { method: 'POST' })
      if (res.ok) fetchData()
    } catch (error) {
      console.error('Failed to check in:', error)
    }
  }

  const handleCancel = async (id: string) => {
    if (confirm('确定要取消该预约吗？')) {
      try {
        const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' })
        if (res.ok) fetchData()
      } catch (error) {
        console.error('Failed to cancel booking:', error)
      }
    }
  }

  const handleMarkNoShow = async (id: string) => {
    if (confirm('确定要标记为爽约吗？')) {
      try {
        const res = await fetch(`/api/bookings/${id}/noshow`, { method: 'POST' })
        if (res.ok) fetchData()
      } catch (error) {
        console.error('Failed to mark as no show:', error)
      }
    }
  }

  const columns = [
    {
      key: 'member',
      header: '会员',
      sortable: true,
      sortKey: 'member.name',
      render: (booking: Booking) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium text-sm">{booking.member.name[0]}</span>
          </div>
          <span className="font-medium">{booking.member.name}</span>
        </div>
      )
    },
    {
      key: 'course',
      header: '课程',
      sortable: true,
      sortKey: 'schedule.course.name',
      render: (booking: Booking) => booking.schedule.course.name
    },
    {
      key: 'date',
      header: '日期',
      sortable: true,
      sortKey: 'schedule.date',
      render: (booking: Booking) => formatDate(booking.schedule.date)
    },
    {
      key: 'time',
      header: '时间',
      sortable: true,
      sortKey: 'schedule.startTime',
      render: (booking: Booking) => (
        <div className="flex items-center gap-1">
          <Clock size={14} className="text-gray-400" />
          {booking.schedule.startTime}
        </div>
      )
    },
    {
      key: 'createdAt',
      header: '预约时间',
      sortable: true,
      render: (booking: Booking) => formatDateTime(booking.createdAt)
    },
    {
      key: 'status',
      header: '状态',
      sortable: true,
      render: (booking: Booking) => (
        <span className={`badge ${getStatusColor(booking.status)}`}>
          {getStatusText(booking.status)}
        </span>
      )
    },
    {
      key: 'actions',
      header: '操作',
      render: (booking: Booking) => (
        <div className="flex items-center gap-2">
          {booking.status === 'booked' && (
            <>
              <button
                onClick={() => handleCheckIn(booking.id)}
                className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 hover:text-green-700"
                title="签到"
              >
                <UserCheck size={16} />
              </button>
              <button
                onClick={() => handleMarkNoShow(booking.id)}
                className="p-1.5 rounded-lg hover:bg-orange-50 text-orange-600 hover:text-orange-700"
                title="标记爽约"
              >
                <XCircle size={16} />
              </button>
              <button
                onClick={() => handleCancel(booking.id)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700"
                title="取消预约"
              >
                <XCircle size={16} />
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">预约管理</h1>
          <p className="text-gray-500 mt-1">共 {bookings.length} 条预约记录</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          新增预约
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">待签到</p>
              <p className="text-xl font-bold text-gray-900">
                {bookings.filter(b => b.status === 'booked').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已签到</p>
              <p className="text-xl font-bold text-gray-900">
                {bookings.filter(b => b.status === 'checkedIn').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">爽约</p>
              <p className="text-xl font-bold text-gray-900">
                {bookings.filter(b => b.status === 'noShow').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已取消</p>
              <p className="text-xl font-bold text-gray-900">
                {bookings.filter(b => b.status === 'cancelled').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <DataTable
          data={bookings}
          columns={columns}
          searchKeys={['member.name', 'schedule.course.name']}
          pageSize={10}
        />
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增预约"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">会员 *</label>
            <select
              required
              className="input"
              value={formData.memberId}
              onChange={(e) => setFormData({ ...formData, memberId: e.target.value })}
            >
              <option value="">选择会员</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.name} - {member.phone}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程排期 *</label>
            <select
              required
              className="input"
              value={formData.scheduleId}
              onChange={(e) => setFormData({ ...formData, scheduleId: e.target.value })}
            >
              <option value="">选择排期</option>
              {schedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {schedule.course.name} - {formatDate(schedule.date)} {schedule.startTime}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="btn btn-secondary"
            >
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              创建预约
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
