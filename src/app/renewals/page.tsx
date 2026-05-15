'use client'

import { useState, useEffect } from 'react'
import { Bell, Calendar, Phone, Mail, AlertTriangle, Check, CreditCard, X } from 'lucide-react'
import DataTable from '@/components/DataTable'
import { formatDate } from '@/lib/utils'
import Modal from '@/components/Modal'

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

interface Reminder {
  id: string
  memberId: string
  type: string
  message: string
  sent: boolean
  sentAt: Date | null
  createdAt: Date
}

export default function RenewalsPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showRenewModal, setShowRenewModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [processing, setProcessing] = useState(false)
  const [renewForm, setRenewForm] = useState({
    amount: '',
    type: 'membership',
    addClasses: 0,
    extendDays: 30,
    description: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setError(null)
      const [membersRes, remindersRes] = await Promise.all([
        fetch('/api/members'),
        fetch('/api/reminders')
      ])
      
      if (!membersRes.ok || !remindersRes.ok) {
        throw new Error('Failed to fetch data')
      }
      
      const membersData = await membersRes.json()
      const remindersData = await remindersRes.json()
      setMembers(membersData)
      setReminders(remindersData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      setError('数据加载失败，请刷新页面重试')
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

  const handleSendReminder = async (member: Member, type: string) => {
    try {
      const messages: Record<string, string> = {
        expiry: `您好 ${member.name}，您的会员即将于 ${formatDate(member.membershipEnd)} 到期，请及时续费`,
        classes: `您好 ${member.name}，您的剩余课时不足 5 节，请及时充值`
      }

      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: member.id,
          type,
          message: messages[type] || '请及时续费'
        })
      })

      if (res.ok) {
        await fetchData()
        alert('提醒发送成功')
      }
    } catch (error) {
      console.error('Failed to send reminder:', error)
      alert('提醒发送失败')
    }
  }

  const handleRenew = async (member: Member) => {
    setSelectedMember(member)
    const end = new Date(member.membershipEnd)
    const now = new Date()
    const extendDays = end < now ? 30 : Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)) + 30
    
    setRenewForm({
      amount: member.membershipType === '年卡' ? '2999' : member.membershipType === '季卡' ? '899' : '299',
      type: 'membership',
      addClasses: 0,
      extendDays,
      description: `${member.name} 续费 ${member.membershipType}`
    })
    setShowRenewModal(true)
  }

  const handleSubmitRenew = async () => {
    if (!selectedMember) return

    try {
      setProcessing(true)
      const newEndDate = new Date(selectedMember.membershipEnd)
      newEndDate.setDate(newEndDate.getDate() + parseInt(renewForm.extendDays.toString()))

      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: selectedMember.id,
          amount: parseFloat(renewForm.amount),
          type: renewForm.type,
          description: renewForm.description,
          updateMember: true,
          newMembershipEnd: newEndDate.toISOString(),
          addClasses: parseInt(renewForm.addClasses.toString()) || 0
        })
      })

      if (res.ok) {
        await fetchData()
        setShowRenewModal(false)
        setSelectedMember(null)
        alert('续费成功')
      }
    } catch (error) {
      console.error('Failed to renew:', error)
      alert('续费失败')
    } finally {
      setProcessing(false)
    }
  }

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
      key: 'lastReminder',
      header: '上次提醒',
      render: (member: Member) => {
        const last = reminders.find(r => r.memberId === member.id)
        if (last) {
          const now = new Date()
          const sentAt = new Date(last.sentAt || last.createdAt)
          const diffHours = Math.floor((now.getTime() - sentAt.getTime()) / (1000 * 60 * 60))
          return (
            <div>
              <span className="text-xs text-gray-600">{formatDate(sentAt)}</span>
              <p className="text-xs text-orange-500">{diffHours < 24 ? `${diffHours}小时前` : `${Math.floor(diffHours / 24)}天前`}</p>
            </div>
          )
        }
        return (
          <span className="text-xs text-gray-400">-</span>
        )
      }
    },
    {
      key: 'actions',
      header: '操作',
      render: (member: Member) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSendReminder(member, 'expiry')}
            className="p-1.5 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100"
            title="发送续费提醒"
          >
            <Bell size={16} />
          </button>
          <button
            onClick={() => handleRenew(member)}
            className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
            title="续费登记"
          >
            <CreditCard size={16} />
          </button>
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

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-gray-600 mb-4">{error}</p>
        <button onClick={fetchData} className="btn btn-primary">
          重新加载
        </button>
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
        {[...expired, ...expiring7Days, ...expiring30Days].filter((v, i, a) => a.findIndex(t => t.id === v.id) === i).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Check className="w-12 h-12 text-green-500 mb-4" />
            <p>暂无需要续费的会员</p>
          </div>
        ) : (
          <DataTable
            data={[...expired, ...expiring7Days, ...expiring30Days].filter((v, i, a) => a.findIndex(t => t.id === v.id) === i)}
            columns={columns}
            searchKeys={['name', 'phone', 'memberNumber']}
            pageSize={10}
          />
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">课时不足的会员 (≤5节)</h2>
        {lowClasses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Check className="w-12 h-12 text-green-500 mb-4" />
            <p>所有会员课时充足</p>
          </div>
        ) : (
          <DataTable
            data={lowClasses}
            columns={columns}
            searchKeys={['name', 'phone', 'memberNumber']}
            pageSize={10}
          />
        )}
      </div>

      <Modal
        isOpen={showRenewModal}
        onClose={() => setShowRenewModal(false)}
        title="续费登记"
        size="md"
      >
        {selectedMember && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="font-medium">{selectedMember.name}</p>
              <p className="text-sm text-gray-500">当前到期：{formatDate(selectedMember.membershipEnd)}</p>
              <p className="text-sm text-gray-500">剩余课时：{selectedMember.remainingClasses} 节</p>
              {new Date(selectedMember.membershipEnd) < new Date() && (
                <p className="text-sm text-red-600 mt-1">⚠️ 会员已过期</p>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">续费金额 (元)</label>
                <input
                  type="number"
                  className="input"
                  value={renewForm.amount}
                  onChange={(e) => setRenewForm({ ...renewForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">续费类型</label>
                <select
                  className="input"
                  value={renewForm.type}
                  onChange={(e) => setRenewForm({ ...renewForm, type: e.target.value })}
                >
                  <option value="membership">会员续费</option>
                  <option value="classes">课时充值</option>
                </select>
              </div>
              {renewForm.type === 'membership' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">延长天数</label>
                  <input
                    type="number"
                    className="input"
                    value={renewForm.extendDays}
                    onChange={(e) => setRenewForm({ ...renewForm, extendDays: parseInt(e.target.value) })}
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">增加课时</label>
                <input
                  type="number"
                  className="input"
                  value={renewForm.addClasses}
                  onChange={(e) => setRenewForm({ ...renewForm, addClasses: parseInt(e.target.value) })}
                />
              </div>
            </div>
            
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm font-medium text-blue-800 mb-2">续费后预览：</p>
              {renewForm.type === 'membership' && (
                <p className="text-sm text-blue-600">
                  新到期日：{(() => {
                    const now = new Date()
                    const currentEnd = new Date(selectedMember.membershipEnd)
                    const extendDays = parseInt(renewForm.extendDays.toString()) || 0
                    let newEnd: Date
                    if (currentEnd < now) {
                      newEnd = new Date(now.getTime() + extendDays * 24 * 60 * 60 * 1000)
                    } else {
                      newEnd = new Date(currentEnd.getTime() + extendDays * 24 * 60 * 60 * 1000)
                    }
                    return formatDate(newEnd)
                  })()}
                </p>
              )}
              {renewForm.type === 'classes' && (
                <p className="text-sm text-blue-600">
                  到期日不变：{formatDate(selectedMember.membershipEnd)}
                </p>
              )}
              <p className="text-sm text-blue-600">
                剩余课时：{selectedMember.remainingClasses + (parseInt(renewForm.addClasses.toString()) || 0)} 节
              </p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
              <textarea
                className="input"
                rows={2}
                value={renewForm.description}
                onChange={(e) => setRenewForm({ ...renewForm, description: e.target.value })}
              />
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setShowRenewModal(false)}
                className="btn btn-secondary"
                disabled={processing}
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitRenew}
                className="btn btn-primary"
                disabled={processing}
              >
                {processing ? '处理中...' : '确认续费'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
