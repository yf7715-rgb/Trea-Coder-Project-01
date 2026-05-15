'use client'

import { useState, useEffect } from 'react'
import { Bell, Calendar, Phone, Mail, AlertTriangle } from 'lucide-react'
import DataTable from '@/components/DataTable'
import { formatDate } from '@/lib/utils'

interface Member {
  id: string
  memberNumber: string
  name: string
  phone: string
  email: string | null
  membershipType: string
  membershipEnd: Date
  remainingClasses: number
  status: string
}

export default function RenewalsPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const res = await fetch('/api/members')
      const data = await res.json()
      setMembers(data)
    } catch (error) {
      console.error('Failed to fetch members:', error)
    } finally {
      setLoading(false)
    }
  }

  const getExpiringMembers = (days: number) => {
    const now = new Date()
    const future = new Date()
    future.setDate(future.getDate() + days)
    return members.filter(m => {
      const end = new Date(m.membershipEnd)
      return end >= now && end <= future
    })
  }

  const getExpiredMembers = () => {
    const now = new Date()
    return members.filter(m => new Date(m.membershipEnd) < now)
  }

  const getLowClassMembers = () => {
    return members.filter(m => m.remainingClasses <= 5)
  }

  const expiring7Days = getExpiringMembers(7)
  const expiring30Days = getExpiringMembers(30)
  const expired = getExpiredMembers()
  const lowClasses = getLowClassMembers()

  const columns = [
    {
      key: 'memberNumber',
      header: '会员编号',
      render: (member: Member) => (
        <span className="font-mono text-sm text-gray-600">{member.memberNumber}</span>
      )
    },
    {
      key: 'name',
      header: '姓名',
      render: (member: Member) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium text-sm">{member.name[0]}</span>
          </div>
          <span className="font-medium">{member.name}</span>
        </div>
      )
    },
    {
      key: 'membershipType',
      header: '卡类型',
      render: (member: Member) => (
        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
          {member.membershipType}
        </span>
      )
    },
    {
      key: 'membershipEnd',
      header: '到期时间',
      render: (member: Member) => {
        const end = new Date(member.membershipEnd)
        const now = new Date()
        const diffDays = Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
        return (
          <div>
            <p>{formatDate(member.membershipEnd)}</p>
            {diffDays <= 0 ? (
              <p className="text-xs text-red-600">已过期 {Math.abs(diffDays)} 天</p>
            ) : diffDays <= 7 ? (
              <p className="text-xs text-red-600">剩余 {diffDays} 天</p>
            ) : diffDays <= 30 ? (
              <p className="text-xs text-orange-600">剩余 {diffDays} 天</p>
            ) : (
              <p className="text-xs text-gray-500">剩余 {diffDays} 天</p>
            )}
          </div>
        )
      }
    },
    {
      key: 'remainingClasses',
      header: '剩余课时',
      render: (member: Member) => (
        <span className={member.remainingClasses <= 5 ? 'text-red-600 font-semibold' : 'font-medium'}>
          {member.remainingClasses} 节
        </span>
      )
    },
    {
      key: 'contact',
      header: '联系方式',
      render: (member: Member) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-sm">
            <Phone size={12} className="text-gray-400" />
            {member.phone}
          </div>
          {member.email && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Mail size={12} />
              {member.email}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      header: '操作',
      render: (member: Member) => (
        <button className="p-1.5 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100">
          <Bell size={16} />
        </button>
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">续费提醒</h1>
        <p className="text-gray-500 mt-1">管理即将到期和课时不足的会员</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-red-50 rounded-xl border border-red-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-red-600">已过期</p>
              <p className="text-2xl font-bold text-red-700">{expired.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-orange-50 rounded-xl border border-orange-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <Bell className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-orange-600">7天内到期</p>
              <p className="text-2xl font-bold text-orange-700">{expiring7Days.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-yellow-50 rounded-xl border border-yellow-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-yellow-600">30天内到期</p>
              <p className="text-2xl font-bold text-yellow-700">{expiring30Days.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 rounded-xl border border-purple-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Bell className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-purple-600">课时不足</p>
              <p className="text-2xl font-bold text-purple-700">{lowClasses.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">需要续费的会员</h2>
        <DataTable
          data={[...expired, ...expiring7Days, ...expiring30Days].filter((v, i, a) => a.findIndex(t => t.id === v.id) === i)}
          columns={columns}
          searchKeys={['name', 'phone', 'memberNumber'] as const}
          pageSize={10}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">课时不足的会员 (≤5节)</h2>
        <DataTable
          data={lowClasses}
          columns={columns}
          searchKeys={['name', 'phone', 'memberNumber'] as const}
          pageSize={10}
        />
      </div>
    </div>
  )
}
