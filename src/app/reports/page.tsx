'use client'

import { useState, useEffect } from 'react'
import { Users, CalendarCheck, TrendingUp, DollarSign, Activity } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

interface Member {
  id: string
  createdAt: Date
  status: string
}

interface Booking {
  id: string
  createdAt: Date
  status: string
}

interface Schedule {
  id: string
  date: Date
}

export default function ReportsPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [membersRes, bookingsRes, schedulesRes] = await Promise.all([
        fetch('/api/members'),
        fetch('/api/bookings'),
        fetch('/api/schedules')
      ])
      const membersData = await membersRes.json()
      const bookingsData = await bookingsRes.json()
      const schedulesData = await schedulesRes.json()
      setMembers(membersData)
      setBookings(bookingsData)
      setSchedules(schedulesData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const thisMonth = new Date()
  thisMonth.setDate(1)
  const thisMonthMembers = members.filter(m => new Date(m.createdAt) >= thisMonth)
  const thisMonthBookings = bookings.filter(b => new Date(b.createdAt) >= thisMonth)
  const checkedInBookings = bookings.filter(b => b.status === 'checkedIn')

  const getMonthlyData = () => {
    const data = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1)
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      
      const monthMembers = members.filter(m => {
        const created = new Date(m.createdAt)
        return created >= monthStart && created <= monthEnd
      }).length
      
      const monthBookings = bookings.filter(b => {
        const created = new Date(b.createdAt)
        return created >= monthStart && created <= monthEnd
      }).length

      data.push({
        month: date.toLocaleDateString('zh-CN', { month: 'short' }),
        新增会员: monthMembers,
        预约数量: monthBookings
      })
    }
    return data
  }

  const getWeeklyData = () => {
    const data = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      date.setHours(0, 0, 0, 0)
      const nextDay = new Date(date)
      nextDay.setDate(nextDay.getDate() + 1)
      
      const dayBookings = bookings.filter(b => {
        const created = new Date(b.createdAt)
        return created >= date && created < nextDay
      }).length

      data.push({
        日期: date.toLocaleDateString('zh-CN', { weekday: 'short' }),
        签到数: dayBookings
      })
    }
    return data
  }

  const attendanceRate = bookings.length > 0 
    ? Math.round((checkedInBookings.length / bookings.length) * 100) 
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">经营报表</h1>
        <p className="text-gray-500 mt-1">门店经营数据概览和分析</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">总会员数</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{members.length}</p>
              <p className="text-sm text-green-600 mt-2">
                <TrendingUp size={14} className="inline mr-1" />
                本月新增 {thisMonthMembers.length} 人
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">总预约数</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{bookings.length}</p>
              <p className="text-sm text-green-600 mt-2">
                <TrendingUp size={14} className="inline mr-1" />
                本月 {thisMonthBookings.length} 次
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <CalendarCheck className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">签到率</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{attendanceRate}%</p>
              <p className="text-sm text-gray-500 mt-2">
                已签到 {checkedInBookings.length} 次
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
              <Activity className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">课程排期</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{schedules.length}</p>
              <p className="text-sm text-gray-500 mt-2">
                已排课程总数
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">月度趋势</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={getMonthlyData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="新增会员" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="预约数量" 
                  stroke="#22c55e" 
                  strokeWidth={2}
                  dot={{ fill: '#22c55e' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">本周签到趋势</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getWeeklyData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="日期" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip />
                <Bar 
                  dataKey="签到数" 
                  fill="#8b5cf6" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">会员状态分布</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">有效会员</span>
                <span className="font-medium text-green-600">{members.filter(m => m.status === 'active').length}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full">
                <div 
                  className="h-full bg-green-500 rounded-full" 
                  style={{ width: `${members.length > 0 ? (members.filter(m => m.status === 'active').length / members.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">已过期会员</span>
                <span className="font-medium text-red-600">{members.filter(m => m.status !== 'active').length}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full">
                <div 
                  className="h-full bg-red-500 rounded-full" 
                  style={{ width: `${members.length > 0 ? (members.filter(m => m.status !== 'active').length / members.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">预约状态分布</h2>
          <div className="space-y-4">
            {['booked', 'checkedIn', 'noShow', 'cancelled'].map(status => {
              const count = bookings.filter(b => b.status === status).length
              const statusNames: Record<string, string> = {
                booked: '已预约',
                checkedIn: '已签到',
                noShow: '爽约',
                cancelled: '已取消'
              }
              const colors: Record<string, string> = {
                booked: 'bg-blue-500',
                checkedIn: 'bg-green-500',
                noShow: 'bg-orange-500',
                cancelled: 'bg-red-500'
              }
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{statusNames[status]}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full">
                    <div 
                      className={`h-full ${colors[status]} rounded-full`}
                      style={{ width: `${bookings.length > 0 ? (count / bookings.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
