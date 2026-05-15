'use client'

import { useState, useEffect } from 'react'
import { Plus, Clock, User, FileText, Trash2 } from 'lucide-react'
import DataTable from '@/components/DataTable'
import Modal from '@/components/Modal'
import { formatDate } from '@/lib/utils'

interface Member {
  id: string
  name: string
}

interface Trainer {
  id: string
  name: string
}

interface TrainingRecord {
  id: string
  date: Date
  duration: number
  content: string
  notes: string | null
  nextPlan: string | null
  member: Member
  trainer: Trainer
}

export default function TrainingPage() {
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const [formData, setFormData] = useState({
    memberId: '',
    trainerId: '',
    date: new Date().toISOString().split('T')[0],
    duration: 60,
    content: '',
    notes: '',
    nextPlan: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [recordsRes, membersRes, trainersRes] = await Promise.all([
        fetch('/api/training'),
        fetch('/api/members'),
        fetch('/api/trainers')
      ])
      const recordsData = await recordsRes.json()
      const membersData = await membersRes.json()
      const trainersData = await trainersRes.json()
      setRecords(recordsData)
      setMembers(membersData)
      setTrainers(trainersData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/training', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      if (res.ok) {
        fetchData()
        setShowModal(false)
      }
    } catch (error) {
      console.error('Failed to create record:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除该训练记录吗？')) {
      try {
        await fetch(`/api/training/${id}`, { method: 'DELETE' })
        fetchData()
      } catch (error) {
        console.error('Failed to delete record:', error)
      }
    }
  }

  const columns = [
    {
      key: 'member',
      header: '会员',
      render: (record: TrainingRecord) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium text-sm">{record.member.name[0]}</span>
          </div>
          <span className="font-medium">{record.member.name}</span>
        </div>
      )
    },
    {
      key: 'trainer',
      header: '教练',
      render: (record: TrainingRecord) => (
        <div className="flex items-center gap-2">
          <User size={16} className="text-gray-400" />
          {record.trainer.name}
        </div>
      )
    },
    {
      key: 'date',
      header: '日期',
      render: (record: TrainingRecord) => formatDate(record.date)
    },
    {
      key: 'duration',
      header: '时长',
      render: (record: TrainingRecord) => (
        <div className="flex items-center gap-1">
          <Clock size={14} className="text-gray-400" />
          {record.duration} 分钟
        </div>
      )
    },
    {
      key: 'content',
      header: '训练内容',
      render: (record: TrainingRecord) => (
        <div className="max-w-xs truncate" title={record.content}>
          {record.content}
        </div>
      )
    },
    {
      key: 'nextPlan',
      header: '下次计划',
      render: (record: TrainingRecord) => (
        <div className="max-w-xs truncate" title={record.nextPlan || ''}>
          {record.nextPlan || '-'}
        </div>
      )
    },
    {
      key: 'actions',
      header: '操作',
      render: (record: TrainingRecord) => (
        <button
          onClick={() => handleDelete(record.id)}
          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700"
        >
          <Trash2 size={16} />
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">私教训练记录</h1>
          <p className="text-gray-500 mt-1">共 {records.length} 条记录</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          新增记录
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <DataTable
          data={records}
          columns={columns}
          searchKeys={['member.name', 'trainer.name', 'content'] as const}
          pageSize={10}
        />
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增训练记录"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">教练 *</label>
              <select
                required
                className="input"
                value={formData.trainerId}
                onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
              >
                <option value="">选择教练</option>
                {trainers.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>{trainer.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">日期 *</label>
              <input
                type="date"
                required
                className="input"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">时长（分钟）</label>
              <input
                type="number"
                className="input"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">训练内容 *</label>
            <textarea
              required
              className="input"
              rows={3}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="请描述本次训练内容..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
            <textarea
              className="input"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="训练中的注意事项..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">下次训练计划</label>
            <textarea
              className="input"
              rows={2}
              value={formData.nextPlan}
              onChange={(e) => setFormData({ ...formData, nextPlan: e.target.value })}
              placeholder="下次训练的计划安排..."
            />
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
              保存记录
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
