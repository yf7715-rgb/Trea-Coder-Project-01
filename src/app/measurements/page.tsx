'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, TrendingUp, Scale, Ruler } from 'lucide-react'
import DataTable from '@/components/DataTable'
import Modal from '@/components/Modal'
import { formatDate } from '@/lib/utils'

interface Member {
  id: string
  name: string
}

interface BodyMeasurement {
  id: string
  date: Date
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
  notes: string | null
  member: Member
}

export default function MeasurementsPage() {
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const [formData, setFormData] = useState({
    memberId: '',
    date: new Date().toISOString().split('T')[0],
    height: '',
    weight: '',
    bmi: '',
    bodyFat: '',
    muscleMass: '',
    waist: '',
    hip: '',
    chest: '',
    arm: '',
    thigh: '',
    notes: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [measurementsRes, membersRes] = await Promise.all([
        fetch('/api/measurements'),
        fetch('/api/members')
      ])
      const measurementsData = await measurementsRes.json()
      const membersData = await membersRes.json()
      setMeasurements(measurementsData)
      setMembers(membersData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data = {
        ...formData,
        height: formData.height ? parseFloat(formData.height) : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        bmi: formData.bmi ? parseFloat(formData.bmi) : null,
        bodyFat: formData.bodyFat ? parseFloat(formData.bodyFat) : null,
        muscleMass: formData.muscleMass ? parseFloat(formData.muscleMass) : null,
        waist: formData.waist ? parseFloat(formData.waist) : null,
        hip: formData.hip ? parseFloat(formData.hip) : null,
        chest: formData.chest ? parseFloat(formData.chest) : null,
        arm: formData.arm ? parseFloat(formData.arm) : null,
        thigh: formData.thigh ? parseFloat(formData.thigh) : null
      }
      const res = await fetch('/api/measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      if (res.ok) {
        fetchData()
        setShowModal(false)
      }
    } catch (error) {
      console.error('Failed to create measurement:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除该体测记录吗？')) {
      try {
        await fetch(`/api/measurements/${id}`, { method: 'DELETE' })
        fetchData()
      } catch (error) {
        console.error('Failed to delete measurement:', error)
      }
    }
  }

  const columns = [
    {
      key: 'member',
      header: '会员',
      render: (m: BodyMeasurement) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 font-medium text-sm">{m.member.name[0]}</span>
          </div>
          <span className="font-medium">{m.member.name}</span>
        </div>
      )
    },
    {
      key: 'date',
      header: '日期',
      render: (m: BodyMeasurement) => formatDate(m.date)
    },
    {
      key: 'height',
      header: '身高',
      render: (m: BodyMeasurement) => m.height ? `${m.height} cm` : '-'
    },
    {
      key: 'weight',
      header: '体重',
      render: (m: BodyMeasurement) => m.weight ? `${m.weight} kg` : '-'
    },
    {
      key: 'bmi',
      header: 'BMI',
      render: (m: BodyMeasurement) => m.bmi ? m.bmi.toFixed(1) : '-'
    },
    {
      key: 'bodyFat',
      header: '体脂率',
      render: (m: BodyMeasurement) => m.bodyFat ? `${m.bodyFat}%` : '-'
    },
    {
      key: 'muscleMass',
      header: '肌肉量',
      render: (m: BodyMeasurement) => m.muscleMass ? `${m.muscleMass} kg` : '-'
    },
    {
      key: 'actions',
      header: '操作',
      render: (m: BodyMeasurement) => (
        <button
          onClick={() => handleDelete(m.id)}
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
          <h1 className="text-2xl font-bold text-gray-900">体测指标</h1>
          <p className="text-gray-500 mt-1">共 {measurements.length} 条记录</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          新增体测
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Scale className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">平均体重</p>
              <p className="text-xl font-bold text-gray-900">
                {measurements.length > 0
                  ? `${(measurements.reduce((sum, m) => sum + (m.weight || 0), 0) / measurements.length).toFixed(1)} kg`
                  : '-'}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
              <Ruler className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">平均BMI</p>
              <p className="text-xl font-bold text-gray-900">
                {measurements.length > 0
                  ? (measurements.reduce((sum, m) => sum + (m.bmi || 0), 0) / measurements.length).toFixed(1)
                  : '-'}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">平均体脂率</p>
              <p className="text-xl font-bold text-gray-900">
                {measurements.length > 0
                  ? `${(measurements.reduce((sum, m) => sum + (m.bodyFat || 0), 0) / measurements.length).toFixed(1)}%`
                  : '-'}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
              <Scale className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">平均肌肉量</p>
              <p className="text-xl font-bold text-gray-900">
                {measurements.length > 0
                  ? `${(measurements.reduce((sum, m) => sum + (m.muscleMass || 0), 0) / measurements.length).toFixed(1)} kg`
                  : '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <DataTable
          data={measurements}
          columns={columns}
          searchKeys={['member.name'] as const}
          pageSize={10}
        />
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="新增体测记录"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">日期 *</label>
              <input
                type="date"
                required
                className="input"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">身高 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">体重 (kg)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">BMI</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.bmi}
                onChange={(e) => setFormData({ ...formData, bmi: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">体脂率 (%)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.bodyFat}
                onChange={(e) => setFormData({ ...formData, bodyFat: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">肌肉量 (kg)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.muscleMass}
                onChange={(e) => setFormData({ ...formData, muscleMass: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">腰围 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.waist}
                onChange={(e) => setFormData({ ...formData, waist: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">臀围 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.hip}
                onChange={(e) => setFormData({ ...formData, hip: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">胸围 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.chest}
                onChange={(e) => setFormData({ ...formData, chest: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">臂围 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.arm}
                onChange={(e) => setFormData({ ...formData, arm: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">腿围 (cm)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={formData.thigh}
                onChange={(e) => setFormData({ ...formData, thigh: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">备注</label>
            <textarea
              className="input"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
